"""
Managed Node Subscription Monitor

This service runs periodically to:
1. Check for managed nodes approaching expiration
2. Send email warnings at 7-day and 3-day marks
3. Auto-delete expired managed nodes
"""

import asyncio
from datetime import datetime, timedelta
from typing import List
import redis.asyncio as redis

from database import RedisDB
from models import ManagedNode
from utils.contabo_client import ContaboClient
from utils.email_sender import email_sender
import os


async def send_expiration_warning(managed_node: ManagedNode, days_remaining: int, db: RedisDB):
    """Send email warning about managed node expiration"""
    
    user = await db.get_user(managed_node.username)
    if not user:
        return
    
    subject = f"⚠️ Your Managed Node Expires in {days_remaining} Days"
    
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #FACC15;">⚠️ Managed Node Expiration Warning</h2>
        
        <p>Hello {user.display_name},</p>
        
        <p>Your managed VPS node will be <strong>automatically deleted</strong> in <strong>{days_remaining} days</strong> if your subscription is not renewed.</p>
        
        <div style="background: #FEF3C7; border-left: 4px solid #FACC15; padding: 15px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #92400E;">Node Details:</h3>
            <ul style="margin: 10px 0;">
                <li><strong>IP Address:</strong> {managed_node.ip_address}:17333</li>
                <li><strong>Tier:</strong> {managed_node.tier}</li>
                <li><strong>Expires:</strong> {managed_node.expires_at}</li>
            </ul>
        </div>
        
        <h3 style="color: #CA8A04;">What happens if you don't renew?</h3>
        <ul>
            <li>✅ The managed VPS will be <strong>completely deleted</strong></li>
            <li>✅ The node will be removed from INOP monitoring</li>
            <li>✅ All blockchain data will be lost</li>
            <li>✅ You'll stop earning IGP from this node</li>
        </ul>
        
        <h3 style="color: #16A34A;">To keep your node running:</h3>
        <p>Renew your <strong>{managed_node.tier}</strong> subscription before it expires.</p>
        
        <a href="https://earn.interchained.org/dashboard" 
           style="display: inline-block; background: linear-gradient(135deg, #FACC15 0%, #CA8A04 100%); 
                  color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; 
                  font-weight: bold; margin: 20px 0;">
            Renew Subscription →
        </a>
        
        <p style="color: #666; font-size: 14px; margin-top: 30px;">
            This is an automated reminder from the Interchained Node Operators Protocol (INOP).
        </p>
    </div>
    """
    
    try:
        await email_sender.send_custom_html_broadcast(
            to_email=user.email,
            subject=subject,
            html_content=html_body
        )
        print(f"✉️  Sent {days_remaining}-day warning email to {user.email} for managed node {managed_node.id}")
    except Exception as e:
        print(f"❌ Failed to send expiration warning email: {str(e)}")


async def delete_expired_managed_node(managed_node: ManagedNode, db: RedisDB):
    """Delete an expired managed node from Contabo and INOP"""
    
    print(f"🗑️  Deleting expired managed node {managed_node.id} (user: {managed_node.username})")
    
    # Delete from Contabo
    try:
        contabo = ContaboClient()
        await contabo.delete_instance(managed_node.instance_id)
        print(f"✅ Deleted Contabo instance {managed_node.instance_id}")
    except Exception as e:
        print(f"⚠️  Failed to delete Contabo instance {managed_node.instance_id}: {str(e)}")
    
    # Flag the node in INOP (if registered)
    if managed_node.node_id:
        try:
            await db.flag_node(managed_node.node_id, True, "Subscription expired - managed node deleted")
            print(f"✅ Flagged node {managed_node.node_id} in INOP")
        except Exception as e:
            print(f"⚠️  Failed to flag node {managed_node.node_id}: {str(e)}")
    
    # Soft delete from database
    await db.delete_managed_node(managed_node.id)
    print(f"✅ Soft deleted managed node {managed_node.id} from database")
    
    # Send deletion notification email
    user = await db.get_user(managed_node.username)
    if user:
        subject = "🗑️ Your Managed Node Has Been Deleted"
        html_body = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #EF4444;">🗑️ Managed Node Deleted</h2>
            
            <p>Hello {user.display_name},</p>
            
            <p>Your managed VPS node has been <strong>automatically deleted</strong> because your subscription expired.</p>
            
            <div style="background: #FEE2E2; border-left: 4px solid #EF4444; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #991B1B;">Deleted Node:</h3>
                <ul style="margin: 10px 0;">
                    <li><strong>IP Address:</strong> {managed_node.ip_address}:17333</li>
                    <li><strong>Tier:</strong> {managed_node.tier}</li>
                    <li><strong>Deleted:</strong> {datetime.now().isoformat()}</li>
                </ul>
            </div>
            
            <p><strong>Note:</strong> Your manually-registered nodes are still active and earning IGP.</p>
            
            <p>To get a new managed node, subscribe to a premium tier:</p>
            
            <a href="https://earn.interchained.org/dashboard" 
               style="display: inline-block; background: linear-gradient(135deg, #FACC15 0%, #CA8A04 100%); 
                      color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; 
                      font-weight: bold; margin: 20px 0;">
                Subscribe Now →
            </a>
            
            <p style="color: #666; font-size: 14px; margin-top: 30px;">
                This is an automated notification from the Interchained Node Operators Protocol (INOP).
            </p>
        </div>
        """
        
        try:
            await email_sender.send_custom_html_broadcast(
                to_email=user.email,
                subject=subject,
                html_content=html_body
            )
            print(f"✉️  Sent deletion notification email to {user.email}")
        except Exception as e:
            print(f"❌ Failed to send deletion notification email: {str(e)}")


async def check_managed_node_expirations(redis_client: redis.Redis):
    """Check for managed nodes approaching expiration and handle accordingly"""
    
    db = RedisDB(redis_client)
    
    # Check for nodes expiring in 7 days
    nodes_7day = await db.get_managed_nodes_expiring_soon(7)
    for node in nodes_7day:
        if not node.warning_7day_sent and node.status != "deleted":
            await send_expiration_warning(node, 7, db)
            node.warning_7day_sent = True
            await db.update_managed_node(node)
    
    # Check for nodes expiring in 3 days
    nodes_3day = await db.get_managed_nodes_expiring_soon(3)
    for node in nodes_3day:
        if not node.warning_3day_sent and node.status != "deleted":
            await send_expiration_warning(node, 3, db)
            node.warning_3day_sent = True
            await db.update_managed_node(node)
    
    # Check for expired nodes (0 or negative days)
    expired_nodes = await db.get_managed_nodes_expiring_soon(0)
    for node in expired_nodes:
        if node.status != "deleted":
            expires_at = datetime.fromisoformat(node.expires_at)
            if expires_at < datetime.now():
                await delete_expired_managed_node(node, db)


async def start_managed_node_monitor(redis_client: redis.Redis):
    """Background task that runs managed node expiration checks every 6 hours"""
    
    print("🚀 Starting managed node expiration monitor...")
    
    while True:
        try:
            print(f"🔍 Checking managed node expirations at {datetime.now().isoformat()}")
            await check_managed_node_expirations(redis_client)
            
            # Run every 6 hours
            await asyncio.sleep(6 * 60 * 60)
            
        except Exception as e:
            print(f"❌ Error in managed node monitor: {str(e)}")
            # Wait 1 hour before retrying on error
            await asyncio.sleep(60 * 60)
