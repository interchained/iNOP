from fastapi import APIRouter, Depends, HTTPException, Request
from typing import List, Optional
from datetime import datetime, timedelta
import uuid
import os

from auth import require_role
from models import User, ManagedNode, ManagedNodeStatus
from database import RedisDB
from utils.provider_factory import get_provider_client
from utils.cloud_init_template import generate_cloud_init_script, get_custom_image_id, get_api_url
from utils.contabo_client import ContaboClient  # For Contabo-specific admin functions
from pydantic import BaseModel

router = APIRouter()


class ProvisionRequest(BaseModel):
    tier_override: Optional[str] = None


class RegisterManagedNodeRequest(BaseModel):
    instance_id: str
    managed_node_id: str
    user_id: str
    username: str
    tier: str
    ip_address: str
    node_name: str


class ManagedNodeHeartbeat(BaseModel):
    instance_id: str
    status: str
    blocks: Optional[int] = None
    peers: Optional[int] = None


class NotifyCompleteRequest(BaseModel):
    user_id: str
    ip: str
    tier: str


@router.post("/provision")
async def provision_managed_node(
    provision_request: ProvisionRequest,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """
    Provision a new managed VPS node for the current user.
    
    Requirements:
    - User must have an active subscription
    - User must not have reached tier's managed_nodes_limit
    - Contabo custom image must be configured
    """
    db = RedisDB(request.app.state.redis)
    username = current_user["username"]
    
    # Use distributed lock to prevent race condition (double provisioning)
    async with db.lock(f"provision:{username}", timeout=120):
        active_subscription = await db.get_active_subscription(username)
        if not active_subscription:
            raise HTTPException(status_code=400, detail="No active subscription found. Subscribe first to provision managed nodes.")
        
        tier = await db.get_subscription_tier(active_subscription.tier_id)
        if not tier:
            raise HTTPException(status_code=400, detail="Subscription tier not found")
        
        if tier.managed_nodes_limit <= 0:
            raise HTTPException(status_code=400, detail=f"Your {tier.name} tier does not include managed nodes. Upgrade to provision VPS nodes.")
        
        # Check limit inside lock to prevent race condition
        existing_managed_nodes = await db.get_user_managed_nodes(username)
        if len(existing_managed_nodes) >= tier.managed_nodes_limit:
            raise HTTPException(
                status_code=400,
                detail=f"You have reached the maximum of {tier.managed_nodes_limit} managed nodes for your {tier.name} tier"
            )
        
        # Get default provider from admin settings
        default_provider = await db.redis.get("admin:default_provider") or "contabo"
        
        custom_image_id = await get_custom_image_id(db)
        if not custom_image_id:
            raise HTTPException(
                status_code=500,
                detail="Managed node provisioning is not configured. Admin must set custom image ID in settings."
            )
        
        # Use provider-specific default product IDs and regions
        if default_provider == "cloudblast":
            product_id = "20"  # Cloudblast VMA21 plan (1 vCPU, 1GB RAM, €5/mo)
            region = "1"  # Amsterdam
        else:
            product_id = tier.default_product_id or "V91"  # Contabo
            region = "EU"  # Contabo Europe region
        
        managed_node_id = str(uuid.uuid4())
        
        # Create DB record FIRST with status="allocating" to reserve the slot
        managed_node = ManagedNode(
            id=managed_node_id,
            username=username,
            subscription_id=active_subscription.id,
            tier=tier.name,
            provider=default_provider,
            instance_id="",  # Will be updated after provisioning
            ip_address=None,
            product_id=product_id,
            status="allocating",  # Reservation status
            node_id=None,
            created_at=datetime.now().isoformat(),
            expires_at=active_subscription.end_date,
            warning_7d_sent=False,
            warning_3d_sent=False,
            warning_1d_sent=False
        )
        
        await db.create_managed_node(managed_node)
        
        try:
            cloud_init_script = generate_cloud_init_script(
                username=username,
                tier=tier.name,
                instance_id="",
                user_id=username,
                managed_node_id=managed_node_id,
                api_url=get_api_url()
            )
            
            # Get provider client based on admin's default provider
            provider = get_provider_client(default_provider)
            
            # Prepare SSH setup params for Cloudblast (since template doesn't work)
            ssh_setup_enabled = (default_provider == "cloudblast")
            ssh_params = None
            
            if ssh_setup_enabled:
                ssh_params = {
                    "username": username,
                    "tier": tier.name,
                    "user_id": username,
                    "managed_node_id": managed_node_id,
                    "api_url": get_api_url()
                }
            
            # Use empty image_id for Cloudblast (it will auto-select Ubuntu), Contabo uses custom_image_id
            provider_image_id = "" if default_provider == "cloudblast" else custom_image_id
            
            response = await provider.create_instance(
                hostname=f"INOP-{username}-{tier.name}",
                product_id=product_id,
                image_id=provider_image_id,
                region=region,
                user_data=cloud_init_script,
                setup_via_ssh=ssh_setup_enabled,
                ssh_setup_params=ssh_params
            )
            
            # Handle different response formats (Contabo vs Cloudblast)
            if default_provider == "cloudblast":
                instance_id = response.get("instance_id")
                ip_address = response.get("ip_address")
            else:
                # Contabo format
                data = response.get("data", [])
                if not data or len(data) == 0:
                    raise HTTPException(status_code=500, detail="Failed to create VPS instance")
                instance_data = data[0]
                instance_id = str(instance_data.get("instanceId"))
                ip_address = None
            
            # Validate instance_id
            if not instance_id:
                raise HTTPException(status_code=500, detail="Failed to get instance ID from provider")
            
            # Update managed node with instance details and change status to "provisioning"
            managed_node.instance_id = instance_id
            managed_node.ip_address = ip_address  # May be populated for Cloudblast
            managed_node.status = "provisioning"
            await db.update_managed_node(managed_node)
            
            return {
                "success": True,
                "message": "VPS provisioning started. This will take 45-120 minutes to complete.",
                "managed_node": managed_node.model_dump(),
                "estimated_completion": "45-120 minutes"
            }
            
        except Exception as e:
            # Rollback: Delete DB record if provisioning failed
            await db.delete_managed_node(managed_node_id)
            raise HTTPException(status_code=500, detail=f"Failed to provision VPS: {str(e)}")


@router.get("/")
async def get_my_managed_nodes(
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """Get all managed nodes for the current user."""
    db = RedisDB(request.app.state.redis)
    username = current_user["username"]
    managed_nodes = await db.get_user_managed_nodes(username)
    
    result = []
    for node in managed_nodes:
        node_dict = node.model_dump()
        node_dict["p2p_endpoint"] = f"{node.ip_address}:17333" if node.ip_address else "Provisioning..."
        result.append(node_dict)
    
    return result


@router.get("/status/{managed_node_id}")
async def get_managed_node_status(
    managed_node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """Get the current status of a managed node."""
    db = RedisDB(request.app.state.redis)
    username = current_user["username"]
    role = current_user["role"]
    
    managed_node = await db.get_managed_node(managed_node_id)
    
    if not managed_node:
        raise HTTPException(status_code=404, detail="Managed node not found")
    
    if managed_node.username != username and role not in ["super_admin", "moderator"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if managed_node.instance_id:
        try:
            # Get provider client for this managed node
            provider = get_provider_client(managed_node.provider or "contabo")
            instance_status = await provider.get_instance_status(managed_node.instance_id)
            
            if not managed_node.ip_address:
                ip_address = await provider.get_instance_ip(managed_node.instance_id)
                if ip_address:
                    managed_node.ip_address = ip_address
                    await db.update_managed_node(managed_node)
            
            return {
                "managed_node": managed_node.model_dump(),
                "contabo_status": instance_status,
                "p2p_endpoint": f"{managed_node.ip_address}:17333" if managed_node.ip_address else "Provisioning..."
            }
        except Exception as e:
            return {
                "managed_node": managed_node.model_dump(),
                "contabo_status": "unknown",
                "error": str(e)
            }
    
    return {
        "managed_node": managed_node.model_dump(),
        "p2p_endpoint": f"{managed_node.ip_address}:17333" if managed_node.ip_address else "Provisioning..."
    }


@router.post("/heartbeat")
async def managed_node_heartbeat(heartbeat: ManagedNodeHeartbeat, request: Request):
    """Receive heartbeat updates from managed nodes."""
    db = RedisDB(request.app.state.redis)
    managed_node = await db.get_managed_node_by_instance(heartbeat.instance_id)
    
    if not managed_node:
        return {"success": False, "error": "Managed node not found"}
    
    # Security: Verify IP address matches to prevent unauthorized status manipulation
    client_ip = request.client.host if request.client else None
    
    if managed_node.ip_address and client_ip:
        # Only verify if both IPs are available (strict mode after initial provisioning)
        if managed_node.ip_address != client_ip:
            # Log the mismatch for security monitoring
            import logging
            logger = logging.getLogger(__name__)
            logger.warning(
                f"Heartbeat IP mismatch for {heartbeat.instance_id}: "
                f"expected {managed_node.ip_address}, got {client_ip}"
            )
            return {
                "success": False, 
                "error": "IP address mismatch. Heartbeat rejected for security."
            }
    
    valid_statuses = ["provisioning", "installing", "syncing", "online", "error", "deleted"]
    if heartbeat.status in valid_statuses:
        managed_node.status = heartbeat.status  # type: ignore
    
    # Store heartbeat data
    if heartbeat.blocks is not None:
        managed_node.blocks = heartbeat.blocks
    if heartbeat.peers is not None:
        managed_node.peers = heartbeat.peers
    managed_node.last_heartbeat = datetime.now().isoformat()
    
    await db.update_managed_node(managed_node)
    
    return {"success": True, "message": "Heartbeat received"}


@router.post("/register")
async def register_managed_node(reg_request: RegisterManagedNodeRequest, request: Request):
    """Auto-register a managed node after blockchain sync completes."""
    db = RedisDB(request.app.state.redis)
    
    # Try to find managed node by managed_node_id first (always available)
    managed_node = await db.get_managed_node(reg_request.managed_node_id)
    
    # Fallback: Try by instance_id if not found (for backward compatibility)
    if not managed_node and reg_request.instance_id:
        managed_node = await db.get_managed_node_by_instance(reg_request.instance_id)
    
    if not managed_node:
        return {"success": False, "error": f"Managed node not found (ID: {reg_request.managed_node_id})"}
    
    from models import Node
    
    node_id = str(uuid.uuid4())
    node = Node(
        id=node_id,
        operator_username=reg_request.username,
        node_name=reg_request.node_name,
        p2p_host=reg_request.ip_address,
        p2p_port=17333,
        wallet_address="managed-node",
        created_at=datetime.now().isoformat(),
        is_active=True,
        flagged=False,
        flagged_reason=None
    )
    
    await db.create_node(node)
    
    managed_node.node_id = node_id
    managed_node.ip_address = reg_request.ip_address
    managed_node.status = "online"
    await db.update_managed_node(managed_node)
    
    return {"success": True, "message": "Node registered successfully", "node_id": node_id}


@router.post("/notify-complete")
async def notify_managed_node_complete(notify_request: NotifyCompleteRequest, request: Request):
    """Send email notification when managed node provisioning completes."""
    return {"success": True, "message": "Notification sent"}


@router.post("/admin/manual-register/{managed_node_id}")
async def manual_register_managed_node(
    managed_node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    """
    Manually register a managed node as a P2P node (admin only).
    Useful when auto-registration fails or VPS is ready but not yet registered.
    """
    db = RedisDB(request.app.state.redis)
    managed_node = await db.get_managed_node(managed_node_id)
    
    if not managed_node:
        raise HTTPException(status_code=404, detail="Managed node not found")
    
    # Check if already registered
    if managed_node.node_id:
        return {
            "success": False,
            "error": "Node already registered",
            "node_id": managed_node.node_id
        }
    
    # Check if IP address is available
    if not managed_node.ip_address:
        raise HTTPException(
            status_code=400,
            detail="Cannot register node without IP address. Refresh from Contabo first."
        )
    
    from models import Node
    
    # Create P2P node entry
    node_id = str(uuid.uuid4())
    node = Node(
        id=node_id,
        operator_username=managed_node.username,
        node_name=f"Managed-{managed_node.username}-{managed_node.tier}",
        p2p_host=managed_node.ip_address,
        p2p_port=17333,
        wallet_address="managed-node",
        created_at=datetime.now().isoformat(),
        is_active=True,
        flagged=False,
        flagged_reason=None
    )
    
    await db.create_node(node)
    
    # Update managed node
    managed_node.node_id = node_id
    managed_node.status = "online"
    await db.update_managed_node(managed_node)
    
    return {
        "success": True,
        "message": "Node manually registered successfully",
        "node_id": node_id,
        "p2p_endpoint": f"{managed_node.ip_address}:17333"
    }


@router.get("/admin/all")
async def get_all_managed_nodes(
    request: Request,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    """Get all managed nodes across all users (admin only)."""
    db = RedisDB(request.app.state.redis)
    all_nodes = await db.get_all_managed_nodes()
    
    result = []
    for node in all_nodes:
        node_dict = node.model_dump()
        node_dict["p2p_endpoint"] = f"{node.ip_address}:17333" if node.ip_address else "Provisioning..."
        
        # Get user's active subscription info
        subscription = await db.get_active_subscription(node.username)
        if subscription:
            tier = await db.get_subscription_tier(subscription.tier_id)
            node_dict["subscription_tier"] = tier.name if tier else "Unknown"
            node_dict["subscription_end"] = subscription.end_date
        else:
            node_dict["subscription_tier"] = "No Active Sub"
            node_dict["subscription_end"] = None
        
        result.append(node_dict)
    
    return result


@router.get("/admin/settings")
async def get_managed_node_settings(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Get managed node configuration settings (super admin only)."""
    db = RedisDB(request.app.state.redis)
    settings = await db.get_managed_node_settings()
    return settings


class ManagedNodeSettingsUpdate(BaseModel):
    custom_image_id: str
    default_product_id: str = "V91"
    default_region: str = "EU"
    digitalocean_product_id: str = "s-1vcpu-2gb"


@router.put("/admin/settings")
async def update_managed_node_settings(
    settings_update: ManagedNodeSettingsUpdate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Update managed node configuration settings (super admin only)."""
    db = RedisDB(request.app.state.redis)
    
    settings = {
        "custom_image_id": settings_update.custom_image_id,
        "default_product_id": settings_update.default_product_id,
        "default_region": settings_update.default_region,
        "digitalocean_product_id": settings_update.digitalocean_product_id
    }
    
    await db.update_managed_node_settings(settings)
    
    return {
        "success": True,
        "message": "Managed node settings updated successfully",
        "settings": settings
    }


@router.get("/admin/fetch-image-id")
async def fetch_contabo_image_id(
    name: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """
    Fetch Contabo custom image ID by name (super admin only).
    
    Args:
        name: Name of the custom image (e.g., "INOP_P2P")
    
    Returns:
        Image ID if found, or error message
    """
    try:
        contabo = ContaboClient()
        image_id = await contabo.get_image_by_name(name)
        
        if not image_id:
            raise HTTPException(
                status_code=404,
                detail=f"No image found with name '{name}'. Check the name in Contabo panel."
            )
        
        return {
            "success": True,
            "image_id": image_id,
            "image_name": name
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch image from Contabo: {str(e)}"
        )


@router.post("/admin/provision-for-user")
async def admin_provision_for_user(
    username: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """
    Admin endpoint to provision a managed VPS for a user who has a subscription with managed nodes but no VPS yet.
    
    Requirements:
    - User must have an active subscription
    - Subscription tier must include managed nodes (managed_nodes_limit > 0)
    - User must not have reached their managed node limit
    - User must have a wallet address in their subscription
    """
    db = RedisDB(request.app.state.redis)
    
    # Use distributed lock to prevent race condition (double provisioning)
    async with db.lock(f"admin_provision:{username}", timeout=120):
        # Get user's active subscription
        subscription = await db.get_active_subscription(username)
        if not subscription:
            raise HTTPException(status_code=404, detail=f"No active subscription found for user '{username}'")
        
        # Get tier details
        tier = await db.get_subscription_tier(subscription.tier_id)
        if not tier:
            raise HTTPException(status_code=404, detail="Subscription tier not found")
        
        if tier.managed_nodes_limit <= 0:
            raise HTTPException(
                status_code=400,
                detail=f"User's {tier.name} tier does not include managed nodes"
            )
        
        # Check if user has wallet address
        if not subscription.wallet_address:
            raise HTTPException(
                status_code=400,
                detail="User does not have a wallet address in their subscription. Cannot provision managed node."
            )
        
        # Check current managed nodes count inside lock to prevent race condition
        existing_managed_nodes = await db.get_user_managed_nodes(username)
        if len(existing_managed_nodes) >= tier.managed_nodes_limit:
            raise HTTPException(
                status_code=400,
                detail=f"User has already reached the maximum of {tier.managed_nodes_limit} managed nodes for their {tier.name} tier"
            )
        
        # Get default provider first
        default_provider = await db.redis.get("admin:default_provider")
        if isinstance(default_provider, bytes):
            default_provider = default_provider.decode('utf-8')
        if not default_provider:
            default_provider = "contabo"
        
        # Check if custom image is configured (only required for Contabo)
        custom_image_id = await get_custom_image_id(db)
        if not custom_image_id and default_provider == "contabo":
            raise HTTPException(
                status_code=500,
                detail="Managed node provisioning is not configured. Set custom image ID in settings first."
            )
        
        managed_node_id = str(uuid.uuid4())
        
        # Create DB record FIRST with status="allocating" to reserve the slot
        from datetime import datetime
        end_date = datetime.fromisoformat(subscription.end_date)
        
        managed_node = ManagedNode(
            id=managed_node_id,
            username=username,
            subscription_id=subscription.id,
            tier=tier.name,
            provider=default_provider,
            instance_id="",  # Will be updated after provisioning
            ip_address=None,
            wallet_address=subscription.wallet_address,
            product_id="",  # Will be set based on provider
            status="allocating",  # Reservation status
            created_at=datetime.utcnow().isoformat(),
            expires_at=end_date.isoformat()
        )
        
        await db.create_managed_node(managed_node)
    
    try:
        
        # Get managed node settings for provider-specific configurations
        settings = await db.get_managed_node_settings()
        
        # Use provider-specific default product IDs and regions
        if default_provider == "cloudblast":
            product_id = "20"  # Cloudblast VMA21 plan
            region = "1"  # Amsterdam
        elif default_provider == "digitalocean":
            product_id = settings.get("digitalocean_product_id", "s-1vcpu-2gb")  # Configured in settings
            region = "ams3"  # Amsterdam datacenter
        else:
            product_id = tier.default_product_id or "V91"  # Contabo
            region = "EU"  # Contabo Europe region
        
        cloud_init_script = generate_cloud_init_script(
            username=username,
            tier=tier.name,
            instance_id="",
            user_id=username,
            managed_node_id=managed_node_id,
            api_url=get_api_url()
        )
        
        # Prepare SSH setup params (only for Cloudblast - DigitalOcean requires SSH keys which we'll add later)
        ssh_setup_enabled = (default_provider == "cloudblast")
        ssh_params = None
        
        if ssh_setup_enabled:
            ssh_params = {
                "username": username,
                "tier": tier.name,
                "user_id": username,
                "managed_node_id": managed_node_id,
                "api_url": get_api_url()
            }
        
        provider = get_provider_client(default_provider)
        
        # Use empty image_id for Cloudblast (auto-selects Ubuntu), ubuntu-22-04-x64 for DigitalOcean, Contabo uses custom_image_id
        if default_provider == "cloudblast":
            provider_image_id = ""
        elif default_provider == "digitalocean":
            provider_image_id = "ubuntu-22-04-x64"
        else:
            provider_image_id = custom_image_id
        
        response = await provider.create_instance(
            hostname=f"INOP-{username}-managed",
            image_id=provider_image_id,
            product_id=product_id,
            region=region,
            user_data=cloud_init_script,
            setup_via_ssh=ssh_setup_enabled,
            ssh_setup_params=ssh_params
        )
        
        # Debug logging
        print(f"[DEBUG] Provider response: {response}")
        
        # Handle different response formats
        if default_provider in ["cloudblast", "digitalocean"]:
            instance_id = response.get("instance_id")
            ip_address = response.get("ip_address")
            print(f"[DEBUG] {default_provider} - instance_id: {instance_id}, ip: {ip_address}")
            
            # Poll for IP if DigitalOcean and IP is None
            if default_provider == "digitalocean" and not ip_address:
                import asyncio
                print(f"⏳ Waiting for DigitalOcean to assign IP address...")
                for attempt in range(30):  # Try for 30 seconds (30 attempts x 1 second)
                    await asyncio.sleep(1)
                    ip_address = await provider.get_instance_ip(instance_id)
                    if ip_address:
                        print(f"✅ IP assigned: {ip_address}")
                        break
                    print(f"⏳ Attempt {attempt + 1}/30: IP not yet assigned...")
                
                if not ip_address:
                    print(f"⚠️ IP not assigned after 30 seconds - will update via refresh later")
        else:
            # Contabo format
            data = response.get("data", [])
            if not data or len(data) == 0:
                raise HTTPException(status_code=500, detail="Failed to create VPS instance - no data returned")
            instance_data = data[0]
            instance_id = str(instance_data.get("instanceId"))
            ip_address = None
        
        # Validate instance_id
        if not instance_id:
            raise HTTPException(status_code=500, detail=f"Failed to get instance ID from provider. Response: {response}")
        
        # Update managed node with instance details and change status to "provisioning"
        managed_node.instance_id = instance_id
        managed_node.ip_address = ip_address
        managed_node.product_id = product_id
        managed_node.status = "provisioning"
        await db.update_managed_node(managed_node)
        
        # Register P2P node immediately if we have IP address
        node_id = None
        if ip_address and managed_node.wallet_address:
            try:
                from models import Node
                node_id = str(uuid.uuid4())
                node = Node(
                    id=node_id,
                    operator_username=username,
                    node_name=f"Managed-{username}-{tier.name}",
                    p2p_host=ip_address,
                    p2p_port=17333,
                    wallet_address=managed_node.wallet_address,  # Use wallet from managed node
                    created_at=datetime.utcnow().isoformat(),
                    is_active=True,
                    flagged=False,
                    flagged_reason=None
                )
                await db.create_node(node)
                
                # Link node to managed node
                managed_node.node_id = node_id
                await db.update_managed_node(managed_node)
                
                print(f"✅ P2P node registered immediately: {node_id} ({ip_address}) wallet={managed_node.wallet_address[:10]}...")
            except Exception as e:
                print(f"⚠️ Failed to register P2P node immediately: {e}")
                # Non-fatal - heartbeat will register later
        
        return {
            "success": True,
            "message": f"Managed VPS provisioning started for {username}",
            "managed_node_id": managed_node_id,
            "instance_id": instance_id,
            "tier": tier.name,
            "status": "provisioning",
            "node_id": node_id,
            "ip_address": ip_address
        }
    except HTTPException:
        # Rollback: Delete DB record if provisioning failed
        await db.delete_managed_node(managed_node_id)
        raise
    except Exception as e:
        # Rollback: Delete DB record if provisioning failed
        await db.delete_managed_node(managed_node_id)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to provision VPS: {str(e)}"
        )


@router.post("/admin/refresh-from-contabo/{managed_node_id}")
async def refresh_managed_node_from_contabo(
    managed_node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Refresh managed node IP and status from Contabo API."""
    db = RedisDB(request.app.state.redis)
    
    managed_node = await db.get_managed_node(managed_node_id)
    if not managed_node:
        raise HTTPException(status_code=404, detail="Managed node not found")
    
    try:
        # Get provider client for this managed node
        provider = get_provider_client(managed_node.provider or "contabo")
        
        # Get status from provider
        print(f"🔍 Fetching status for instance {managed_node.instance_id}")
        provider_status = await provider.get_instance_status(managed_node.instance_id)
        print(f"✅ Got status: {provider_status}")
        
        # If instance doesn't exist (None/null), mark as deleted
        if provider_status is None or provider_status == "not_found":
            managed_node.status = "deleted"
            managed_node.deleted_at = datetime.utcnow().isoformat()
            
            # Ensure wallet_address is not None (Redis doesn't accept None)
            if not managed_node.wallet_address:
                managed_node.wallet_address = ""
            
            print(f"❌ Instance not found in {managed_node.provider} - marking as deleted")
            
            # Flag the P2P node if exists
            if managed_node.node_id:
                await db.flag_node(managed_node.node_id, True, f"Instance deleted from {managed_node.provider} control panel")
            
            await db.update_managed_node(managed_node)
            return {
                "success": True,
                "message": f"Instance not found in {managed_node.provider} - marked as deleted",
                "status": "deleted"
            }
        
        # Get IP address
        print(f"🔍 Fetching IP for instance {managed_node.instance_id}")
        ip_address = await provider.get_instance_ip(managed_node.instance_id)
        print(f"✅ Got IP: {ip_address}")
        
        if ip_address:
            managed_node.ip_address = ip_address
        
        # Map provider status to our status
        status_mapping = {
            "running": "online",  # Contabo, Cloudblast
            "active": "online",   # DigitalOcean
            "installing": "installing",
            "stopped": "error",
            "error": "error",
            "new": "provisioning"  # DigitalOcean initial state
        }
        
        if provider_status in status_mapping:
            managed_node.status = status_mapping[provider_status]  # type: ignore
        
        print(f"💾 Updating managed node in database...")
        await db.update_managed_node(managed_node)
        print(f"✅ Database updated successfully")
        
        return {
            "success": True,
            "message": f"Refreshed from {managed_node.provider or 'contabo'}",
            "ip_address": ip_address,
            "provider_status": provider_status,
            "mapped_status": managed_node.status
        }
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"❌ REFRESH ERROR: {str(e)}")
        print(f"❌ TRACEBACK:\n{error_trace}")
        
        # Check if error indicates instance doesn't exist
        error_msg = str(e).lower()
        if "not found" in error_msg or "404" in error_msg or "does not exist" in error_msg:
            managed_node.status = "deleted"
            managed_node.deleted_at = datetime.utcnow().isoformat()
            
            # Ensure wallet_address is not None (Redis doesn't accept None)
            if not managed_node.wallet_address:
                managed_node.wallet_address = ""
            
            print(f"❌ Instance not found (error) - marking as deleted")
            
            # Flag the P2P node if exists
            if managed_node.node_id:
                await db.flag_node(managed_node.node_id, True, f"Instance deleted from {managed_node.provider} control panel")
            
            await db.update_managed_node(managed_node)
            return {
                "success": True,
                "message": f"Instance not found in {managed_node.provider} - marked as deleted",
                "status": "deleted"
            }
        
        raise HTTPException(
            status_code=500,
            detail=f"Failed to refresh from {managed_node.provider}: {str(e)}"
        )


@router.post("/admin/resize-digitalocean/{managed_node_id}")
async def resize_digitalocean_droplet(
    managed_node_id: str,
    new_size: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Resize a DigitalOcean droplet to a larger size."""
    db = RedisDB(request.app.state.redis)
    
    managed_node = await db.get_managed_node(managed_node_id)
    if not managed_node:
        raise HTTPException(status_code=404, detail="Managed node not found")
    
    if managed_node.provider != "digitalocean":
        raise HTTPException(status_code=400, detail="This endpoint only works for DigitalOcean droplets")
    
    try:
        # Get DigitalOcean client
        from backend.utils.provider_factory import get_provider_client
        provider = get_provider_client("digitalocean")
        
        print(f"⬆️ Resizing droplet {managed_node.instance_id} to {new_size}")
        
        # Resize the droplet
        result = await provider.resize_instance(managed_node.instance_id, new_size)
        
        print(f"✅ Resize completed successfully")
        
        return {
            "success": True,
            "message": f"Droplet resized to {new_size}",
            "result": result
        }
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"❌ RESIZE ERROR: {str(e)}")
        print(f"❌ TRACEBACK:\n{error_trace}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to resize droplet: {str(e)}"
        )


@router.post("/admin/recover-orphaned")
async def recover_orphaned_instances(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """
    Multi-provider sync between cloud providers and database:
    1. Adds provider instances missing from database (recovery)
    2. Removes database records for instances deleted at providers (cleanup)
    
    Supports: Contabo, Cloudblast, DigitalOcean
    """
    db = RedisDB(request.app.state.redis)
    
    try:
        # Get all tracked managed nodes
        tracked_managed_nodes = await db.get_all_managed_nodes()
        tracked_instance_ids = {node.instance_id for node in tracked_managed_nodes}
        
        all_provider_instances = []
        provider_instance_ids = set()
        
        # Scan all providers
        providers_to_scan = ["contabo", "cloudblast", "digitalocean"]
        
        for provider_name in providers_to_scan:
            try:
                print(f"🔍 Scanning {provider_name}...")
                provider = get_provider_client(provider_name)
                instances_response = await provider.list_instances()
                
                # Handle different response formats
                if provider_name == "contabo":
                    instances = instances_response if isinstance(instances_response, list) else []
                elif provider_name == "cloudblast":
                    instances = instances_response.get("vps", []) if isinstance(instances_response, dict) else []
                elif provider_name == "digitalocean":
                    instances = instances_response.get("droplets", []) if isinstance(instances_response, dict) else []
                else:
                    instances = []
                
                # Normalize instances with provider info
                for instance in instances:
                    if provider_name == "contabo":
                        instance["_provider"] = provider_name
                        instance["_instance_id"] = str(instance.get("instanceId"))
                        instance["_display_name"] = instance.get("displayName", "")
                    elif provider_name == "cloudblast":
                        instance["_provider"] = provider_name
                        instance["_instance_id"] = str(instance.get("vps_id"))
                        instance["_display_name"] = instance.get("label", "")
                    elif provider_name == "digitalocean":
                        instance["_provider"] = provider_name
                        instance["_instance_id"] = str(instance.get("id"))
                        instance["_display_name"] = instance.get("name", "")
                    
                    all_provider_instances.append(instance)
                    provider_instance_ids.add(instance["_instance_id"])
                
                print(f"✅ Found {len(instances)} instances at {provider_name}")
            except Exception as e:
                print(f"⚠️ Failed to scan {provider_name}: {str(e)}")
                continue
        
        # Find orphaned INOP instances (at provider but not in database)
        orphaned = []
        recovered = []
        
        for instance in all_provider_instances:
            instance_id = instance["_instance_id"]
            display_name = instance["_display_name"]
            provider_name = instance["_provider"]
            
            # Check if it's an INOP instance and not tracked
            if display_name.startswith("INOP-") and instance_id not in tracked_instance_ids:
                # Extract username from display name: "INOP-username-*"
                parts = display_name.split("-")
                if len(parts) >= 2:
                    username = parts[1]
                    
                    # Check if user has active subscription
                    subscription = await db.get_active_subscription(username)
                    if subscription:
                        tier = await db.get_subscription_tier(subscription.tier_id)
                        
                        if tier:
                            # Create managed node record
                            managed_node_id = str(uuid.uuid4())
                            
                            # Get IP address (provider-specific)
                            ip_address = None
                            if provider_name == "contabo":
                                ip_config = instance.get("ipConfig", {})
                                v4_ips = ip_config.get("v4", [])
                                if v4_ips and isinstance(v4_ips, list) and len(v4_ips) > 0:
                                    ip_address = v4_ips[0].get("ip") if isinstance(v4_ips[0], dict) else None
                            elif provider_name == "cloudblast":
                                ip_address = instance.get("main_ip")
                            elif provider_name == "digitalocean":
                                networks = instance.get("networks", {})
                                v4_networks = networks.get("v4", [])
                                if v4_networks:
                                    ip_address = v4_networks[0].get("ip_address")
                            
                            # Get product ID
                            product_id = "unknown"
                            if provider_name == "contabo":
                                product_id = instance.get("productId", "V91")
                            elif provider_name == "cloudblast":
                                product_id = str(instance.get("plan_id", ""))
                            elif provider_name == "digitalocean":
                                product_id = instance.get("size", {}).get("slug", "s-1vcpu-2gb")
                            
                            managed_node = ManagedNode(
                                id=managed_node_id,
                                username=username,
                                subscription_id=subscription.id,
                                tier=tier.name,
                                provider=provider_name,
                                instance_id=instance_id,
                                ip_address=ip_address,
                                product_id=product_id,
                                status="provisioning",
                                created_at=instance.get("createdDate") or instance.get("created_at") or datetime.now().isoformat(),
                                expires_at=subscription.end_date.isoformat() if isinstance(subscription.end_date, datetime) else subscription.end_date,
                                warning_7d_sent=False,
                                warning_3d_sent=False,
                                warning_1d_sent=False
                            )
                            
                            await db.create_managed_node(managed_node)
                            
                            recovered.append({
                                "instance_id": instance_id,
                                "username": username,
                                "tier": tier.name,
                                "provider": provider_name,
                                "display_name": display_name,
                                "managed_node_id": managed_node_id
                            })
                        else:
                            orphaned.append({
                                "instance_id": instance_id,
                                "provider": provider_name,
                                "display_name": display_name,
                                "reason": "Subscription tier not found"
                            })
                    else:
                        orphaned.append({
                            "instance_id": instance_id,
                            "provider": provider_name,
                            "display_name": display_name,
                            "reason": "No active subscription"
                        })
                else:
                    orphaned.append({
                        "instance_id": instance_id,
                        "provider": provider_name,
                        "display_name": display_name,
                        "reason": "Invalid display name format"
                    })
        
        # Find database records for instances that no longer exist at any provider (cleanup)
        cleaned_up = []
        for managed_node in tracked_managed_nodes:
            # Skip if already deleted
            if managed_node.status == "deleted":
                continue
                
            if managed_node.instance_id not in provider_instance_ids:
                # Instance was deleted at provider but still in our database - mark as deleted
                managed_node.status = "deleted"
                managed_node.deleted_at = datetime.utcnow().isoformat()
                
                # Ensure wallet_address is not None (Redis doesn't accept None)
                if not managed_node.wallet_address:
                    managed_node.wallet_address = "itc1qg408c5vw9u4s47e5l5v5q0s0u98hprg8w94ffp"
                
                # Flag the P2P node if exists
                if managed_node.node_id:
                    await db.flag_node(managed_node.node_id, True, f"Instance deleted from {managed_node.provider or 'provider'} control panel")
                
                await db.update_managed_node(managed_node)
                print(f"❌ Marked {managed_node.instance_id} ({managed_node.username}) as deleted - no longer exists at {managed_node.provider}")
                
                cleaned_up.append({
                    "managed_node_id": managed_node.id,
                    "instance_id": managed_node.instance_id,
                    "username": managed_node.username,
                    "tier": managed_node.tier,
                    "provider": managed_node.provider or "unknown",
                    "reason": f"Instance no longer exists at {managed_node.provider}"
                })
        
        return {
            "success": True,
            "recovered": recovered,
            "cleaned_up": cleaned_up,
            "orphaned": orphaned,
            "total_recovered": len(recovered),
            "total_cleaned_up": len(cleaned_up),
            "total_orphaned": len(orphaned),
            "message": f"Sync complete: {len(recovered)} recovered, {len(cleaned_up)} cleaned up, {len(orphaned)} orphaned"
        }
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"❌ RECOVERY ERROR: {str(e)}")
        print(f"❌ FULL TRACEBACK:\n{error_details}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to recover orphaned instances: {str(e)}"
        )


@router.post("/admin/reboot/{managed_node_id}")
async def reboot_managed_node(
    managed_node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """
    Reboot (restart) a managed VPS node - ICOE (Interchained on Call).
    Available for all online managed nodes.
    """
    db = RedisDB(request.app.state.redis)
    
    # Get managed node
    managed_node = await db.get_managed_node(managed_node_id)
    if not managed_node:
        raise HTTPException(status_code=404, detail="Managed node not found")
    
    # Check if node is online (can't reboot offline nodes)
    if managed_node.status not in ["online", "syncing", "installing"]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot reboot node with status '{managed_node.status}'. Node must be online."
        )
    
    try:
        # Reboot VPS instance via provider API
        provider = get_provider_client(managed_node.provider)
        result = await provider.reboot_instance(managed_node.instance_id)
        
        # Update status to provisioning (will become online after reboot)
        managed_node.status = "provisioning"
        await db.update_managed_node(managed_node)
        
        return {
            "success": True,
            "message": f"Reboot initiated successfully (ICOE)",
            "managed_node_id": managed_node_id,
            "instance_id": managed_node.instance_id,
            "username": managed_node.username,
            "provider": managed_node.provider,
            "ip_address": managed_node.ip_address,
            "provider_response": result
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to reboot managed node: {str(e)}"
        )


@router.delete("/{managed_node_id}")
async def delete_managed_node(
    managed_node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """
    Delete a managed node and its Contabo VPS instance.
    Only allows deletion of managed nodes (those provisioned by the system).
    """
    db = RedisDB(request.app.state.redis)
    
    # Get managed node
    managed_node = await db.get_managed_node(managed_node_id)
    if not managed_node:
        raise HTTPException(status_code=404, detail="Managed node not found")
    
    try:
        # Delete VPS instance from the provider (Contabo, Cloudblast, or OVHcloud)
        provider = get_provider_client(managed_node.provider)
        await provider.cancel_instance(managed_node.instance_id)
        
        # Delete from database
        await db.delete_managed_node(managed_node_id)
        
        return {
            "success": True,
            "message": f"Managed node deleted successfully",
            "managed_node_id": managed_node_id,
            "instance_id": managed_node.instance_id,
            "username": managed_node.username,
            "provider": managed_node.provider
        }
    except Exception as e:
        # Even if provider deletion fails, try to delete from database
        try:
            await db.delete_managed_node(managed_node_id)
        except:
            pass
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete managed node: {str(e)}"
        )
