from fastapi import APIRouter, Depends, HTTPException, status, Request
from models import NodeCreate, Node
from auth import require_role, verify_2fa_code
from database import RedisDB
import datetime as dt
import uuid
from typing import Optional

router = APIRouter()

@router.get("/usernames")
async def get_all_usernames(
    request: Request,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    """Get all usernames for managed service dropdown (admin-only)"""
    db = RedisDB(request.app.state.redis)
    users = await db.get_all_users()
    
    # Return simplified list with username and subscription info
    user_list = []
    for user in users:
        subscription = await db.get_subscription(user.username)
        tier_name = "Free"
        
        if subscription and subscription.is_active:
            end_date = dt.datetime.fromisoformat(subscription.end_date)
            if end_date >= dt.datetime.utcnow():
                tier = await db.get_subscription_tier(subscription.tier_id)
                if tier:
                    tier_name = tier.name
        
        user_list.append({
            "username": user.username,
            "email": user.email,
            "tier": tier_name
        })
    
    return sorted(user_list, key=lambda x: x["username"])

@router.post("", response_model=Node)
async def create_node(
    node_data: NodeCreate,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin")),
    for_username: Optional[str] = None
):
    db = RedisDB(request.app.state.redis)
    
    # 2FA verification for operators and moderators (wallet-related functionality)
    # Super admins are exempt from 2FA check for add node operations
    if current_user["role"] in ["operator", "moderator"]:
        user = await db.get_user(current_user["username"])
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Require 2FA if enabled
        if user.two_factor_enabled:
            if not node_data.two_factor_code:
                raise HTTPException(
                    status_code=403,
                    detail="2FA code required for adding nodes (wallet-related operation)"
                )
            
            if not verify_2fa_code(user.two_factor_secret, node_data.two_factor_code, user.recovery_codes):
                raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    # Handle managed service: admins can add nodes for other users
    target_username = current_user["username"]
    is_managed_service = False
    
    if for_username:
        # Only moderators and super_admins can add nodes for others
        if current_user["role"] not in ["moderator", "super_admin"]:
            raise HTTPException(
                status_code=403,
                detail="Only admins can add nodes on behalf of other users"
            )
        
        # Verify the target user exists
        target_user = await db.get_user(for_username)
        if not target_user:
            raise HTTPException(
                status_code=404,
                detail=f"User '{for_username}' not found"
            )
        
        target_username = for_username
        is_managed_service = True
    
    # Check node limits:
    # - Super admin & Moderator get unlimited nodes when adding for themselves
    # - Admins adding for managed users: check target user's subscription limit
    # - Operators: always check subscription limits
    is_admin = current_user["role"] in ["super_admin", "moderator"]
    should_check_limit = (
        not is_admin or 
        is_managed_service
    )
    
    if should_check_limit:
        # Check node limit based on subscription status
        existing_nodes = await db.get_operator_nodes(target_username)
        subscription = await db.get_subscription(target_username)
        
        # Determine max nodes allowed
        max_nodes_allowed = 1  # Default for free users
        
        if subscription and subscription.is_active:
            # User has active subscription - check tier limits
            end_date = dt.datetime.fromisoformat(subscription.end_date)
            if end_date >= dt.datetime.utcnow():
                tier = await db.get_subscription_tier(subscription.tier_id)
                if tier:
                    max_nodes_allowed = tier.max_nodes
        
        # Check if user has reached their node limit
        if len(existing_nodes) >= max_nodes_allowed:
            user_label = f"User '{target_username}'" if is_managed_service else "You"
            
            if max_nodes_allowed == 1:
                raise HTTPException(
                    status_code=403,
                    detail=f"{user_label} can only register 1 node on the Free tier. Upgrade to Premium to register more nodes!"
                )
            else:
                raise HTTPException(
                    status_code=403,
                    detail=f"{user_label} {'has' if is_managed_service else 'have'} reached the node limit ({max_nodes_allowed} nodes). Upgrade subscription to register more nodes."
                )
    
    # Normalize host to lowercase to prevent duplicates
    p2p_host_normalized = node_data.p2p_host.lower().strip()
    
    # Check if this P2P endpoint is already claimed
    is_duplicate = await db.check_duplicate_node(
        p2p_host_normalized,
        node_data.p2p_port,
        target_username
    )
    
    if is_duplicate:
        raise HTTPException(
            status_code=400, 
            detail="This P2P endpoint (domain:port) is already claimed by another node operator (one node per server globally). Please use a different endpoint."
        )
    
    node = Node(
        id=str(uuid.uuid4()),
        operator_username=target_username,
        node_name=node_data.node_name,
        p2p_host=p2p_host_normalized,
        p2p_port=node_data.p2p_port,
        wallet_address=node_data.wallet_address,
        created_at=dt.datetime.utcnow().isoformat(),
        is_active=True,
        flagged=False
    )
    
    await db.create_node(node)
    
    return node

@router.put("/{node_id}", response_model=Node)
async def update_node(
    node_id: str,
    node_data: NodeCreate,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    db = RedisDB(request.app.state.redis)
    
    # Get existing node
    existing_node = await db.get_node(node_id)
    if not existing_node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    # Verify ownership (non-admins can only edit their own nodes)
    if current_user["role"] == "operator" and existing_node.operator_username != current_user["username"]:
        raise HTTPException(status_code=403, detail="You can only edit your own nodes")
    
    # Normalize host
    p2p_host_normalized = node_data.p2p_host.lower().strip()
    
    # Check for duplicates (excluding current node)
    is_duplicate = await db.check_duplicate_node_excluding(
        p2p_host_normalized,
        node_data.p2p_port,
        current_user["username"],
        node_id
    )
    
    if is_duplicate:
        raise HTTPException(
            status_code=400, 
            detail="This P2P endpoint is already claimed by another node"
        )
    
    # Update the node
    updated_node = Node(
        id=existing_node.id,
        operator_username=existing_node.operator_username,
        node_name=node_data.node_name,
        p2p_host=p2p_host_normalized,
        p2p_port=node_data.p2p_port,
        wallet_address=node_data.wallet_address,
        created_at=existing_node.created_at,
        is_active=existing_node.is_active,
        flagged=existing_node.flagged
    )
    
    await db.update_node(updated_node)
    
    return updated_node

@router.get("/my-nodes", response_model=list[Node])
async def get_my_nodes(
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    db = RedisDB(request.app.state.redis)
    nodes = await db.get_operator_nodes(current_user["username"])
    return nodes

@router.get("/all", response_model=list[Node])
async def get_all_nodes(
    request: Request,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    db = RedisDB(request.app.state.redis)
    nodes = await db.get_all_nodes()
    return nodes

@router.get("/{node_id}/status")
async def get_node_status(
    node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    db = RedisDB(request.app.state.redis)
    
    node = await db.get_node(node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    if current_user["role"] == "operator" and node.operator_username != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    status = await db.get_node_status(node_id)
    IGP = await db.get_node_points(node_id)
    
    return {
        "node": node,
        "status": status,
        "IGP": IGP
    }

@router.get("/{node_id}/IGP")
async def get_node_points(
    node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    db = RedisDB(request.app.state.redis)
    
    node = await db.get_node(node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    if current_user["role"] == "operator" and node.operator_username != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    IGP = await db.get_node_points(node_id)
    
    return IGP or {"message": "No IGP recorded yet"}
