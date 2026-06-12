"""
Node Health Monitor Service

This service runs periodically to:
1. Check for managed nodes that haven't sent heartbeat in 10 minutes
2. Auto-flag nodes that are unresponsive
3. Alert admins about unhealthy nodes
"""

import asyncio
from datetime import datetime, timedelta
import redis.asyncio as redis

from database import RedisDB
from models import ManagedNode


async def check_node_health(redis_client: redis.Redis):
    """Check health of all managed nodes and flag unresponsive ones"""
    
    db = RedisDB(redis_client)
    
    # Get all active managed nodes
    all_nodes = await db.get_all_managed_nodes()
    active_nodes = [n for n in all_nodes if n.status not in ["deleted", "error"]]
    
    unhealthy_count = 0
    recovered_count = 0
    
    for node in active_nodes:
        # Skip if no node_id (not registered yet)
        if not node.node_id:
            continue
        
        # Get the P2P node data
        p2p_node = await db.get_node(node.node_id)
        if not p2p_node:
            continue
        
        # Check last seen time
        if hasattr(p2p_node, 'last_seen') and p2p_node.last_seen:
            try:
                last_seen = datetime.fromisoformat(p2p_node.last_seen)
                time_since_seen = datetime.utcnow() - last_seen
                
                # Flag if not seen in 10 minutes (20 missed heartbeats at 30s intervals)
                if time_since_seen > timedelta(minutes=10):
                    # Only flag if not already flagged
                    if not p2p_node.is_flagged:
                        await db.flag_node(
                            node.node_id,
                            True,
                            f"Auto-flagged: No heartbeat for {int(time_since_seen.total_seconds() / 60)} minutes"
                        )
                        print(f"🚨 Auto-flagged unresponsive node: {node.ip_address} (last seen {int(time_since_seen.total_seconds() / 60)}m ago)")
                        unhealthy_count += 1
                else:
                    # Unflag if it's responding again
                    if p2p_node.is_flagged and "Auto-flagged" in (p2p_node.flag_reason or ""):
                        await db.flag_node(node.node_id, False, None)
                        print(f"✅ Auto-recovered: {node.ip_address} is responding again")
                        recovered_count += 1
            except Exception as e:
                print(f"⚠️ Error checking health for node {node.id}: {e}")
    
    if unhealthy_count > 0 or recovered_count > 0:
        print(f"📊 Health check complete: {unhealthy_count} flagged, {recovered_count} recovered")
    
    return unhealthy_count, recovered_count


async def start_node_health_monitor(redis_client: redis.Redis):
    """Background task that runs node health checks every 5 minutes"""
    
    print("🏥 Starting node health monitor (auto-flag unresponsive nodes)...")
    
    while True:
        try:
            await check_node_health(redis_client)
            
            # Run every 5 minutes
            await asyncio.sleep(5 * 60)
            
        except Exception as e:
            print(f"❌ Error in node health monitor: {str(e)}")
            # Wait 1 minute before retrying on error
            await asyncio.sleep(60)
