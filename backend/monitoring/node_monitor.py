import asyncio
import socket
import httpx
import logging
import struct
import hashlib
import random
import time as time_module
from datetime import datetime
from database import RedisDB
from models import NodeStatus, NodePoints
from config import settings

# Interchained P2P protocol constants
# Interchained network magic bytes
MAINNET_MAGIC = bytes.fromhex("1C7CD00D")
PROTOCOL_VERSION = 70015
NODE_NETWORK = 1

def create_bitcoin_message(command: str, payload: bytes) -> bytes:
    """Create a Bitcoin P2P protocol message with header."""
    # Magic bytes (4 bytes)
    magic = MAINNET_MAGIC
    
    # Command name (12 bytes, null-padded)
    command_bytes = command.encode('ascii') + b'\x00' * (12 - len(command))
    
    # Payload length (4 bytes, little-endian)
    length = struct.pack('<I', len(payload))
    
    # Checksum (4 bytes) - first 4 bytes of double SHA256
    checksum = hashlib.sha256(hashlib.sha256(payload).digest()).digest()[:4]
    
    return magic + command_bytes + length + checksum + payload

def create_version_payload(recv_host: str, recv_port: int) -> bytes:
    """Create version message payload for Bitcoin P2P handshake."""
    payload = b''
    
    # Protocol version (4 bytes, little-endian)
    payload += struct.pack('<i', PROTOCOL_VERSION)
    
    # Services (8 bytes, little-endian)
    payload += struct.pack('<Q', NODE_NETWORK)
    
    # Timestamp (8 bytes, little-endian)
    payload += struct.pack('<q', int(time_module.time()))
    
    # Recipient address (26 bytes)
    payload += struct.pack('<Q', NODE_NETWORK)  # Services
    # Convert IPv4 to IPv6-mapped format
    try:
        ip_bytes = socket.inet_pton(socket.AF_INET6, f"::ffff:{recv_host}")
    except:
        # Fallback for localhost/invalid IPs
        ip_bytes = b'\x00' * 16
    payload += ip_bytes
    payload += struct.pack('>H', recv_port)  # Port (big-endian)
    
    # Sender address (26 bytes) - use zeros for simplicity
    payload += struct.pack('<Q', NODE_NETWORK)
    payload += b'\x00' * 16  # IP
    payload += struct.pack('>H', 8333)  # Port
    
    # Nonce (8 bytes) - random value to detect self-connections
    payload += struct.pack('<Q', random.getrandbits(64))
    
    # User agent (variable length) - empty for minimal implementation
    payload += b'\x00'
    
    # Start height (4 bytes) - our blockchain height (0 for monitoring)
    payload += struct.pack('<i', 0)
    
    # Relay flag (1 byte) - whether to relay transactions
    payload += b'\x01'
    
    return payload

async def check_p2p_connection(host: str, port: int, timeout: int = 10) -> tuple:
    """
    Perform Bitcoin P2P protocol handshake to verify it's a real Interchained node.
    Returns (success: bool, node_height: int, latency: int)
    """
    try:
        start_time = asyncio.get_event_loop().time()
        
        logging.debug(f"P2P check starting for {host}:{port}")
        
        # Open connection
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(host, port),
            timeout=timeout
        )
        
        logging.debug(f"P2P TCP connection established to {host}:{port}")
        
        # Send version message
        version_payload = create_version_payload(host, port)
        version_msg = create_bitcoin_message('version', version_payload)
        writer.write(version_msg)
        await writer.drain()
        
        # Read version message response (24-byte header minimum)
        try:
            header = await asyncio.wait_for(reader.readexactly(24), timeout=3)
            
            # Parse header
            magic = header[:4]
            command = header[4:16].rstrip(b'\x00').decode('ascii')
            payload_length = struct.unpack('<I', header[16:20])[0]
            
            # Verify magic bytes match expected network
            if magic != MAINNET_MAGIC:
                logging.info(f"P2P check FAILED for {host}:{port} - Invalid magic bytes: {magic.hex()} (expected {MAINNET_MAGIC.hex()})")
                writer.close()
                await writer.wait_closed()
                return False, 0, 0
            
            # Read version payload to extract start_height
            node_height = 0
            if command == 'version' and payload_length > 0 and payload_length < 1000000:
                payload = await asyncio.wait_for(reader.read(payload_length), timeout=2)
                
                # Parse version payload to extract start_height
                # Format: version(4) + services(8) + timestamp(8) + addr_recv(26) + addr_from(26) + nonce(8) + user_agent(varint+string) + start_height(4)
                try:
                    offset = 80  # Skip to user_agent (after nonce)
                    # Read user_agent length (varint - we'll just read first byte for simplicity)
                    if len(payload) > offset:
                        user_agent_len = payload[offset]
                        offset += 1
                        
                        # Skip user_agent string
                        if user_agent_len < 255:  # Sanity check
                            offset += user_agent_len
                            
                            # Read start_height (4 bytes, little-endian)
                            if len(payload) >= offset + 4:
                                node_height = struct.unpack('<i', payload[offset:offset+4])[0]
                                logging.info(f"P2P check SUCCESS for {host}:{port} - Node height: {node_height}")
                except Exception as e:
                    logging.debug(f"Could not parse start_height from {host}:{port}: {e}")
                
                latency = int((asyncio.get_event_loop().time() - start_time) * 1000)
                writer.close()
                await writer.wait_closed()
                return True, node_height, latency
            
        except asyncio.TimeoutError:
            # Timeout waiting for response - probably not a Bitcoin node
            pass
        
        writer.close()
        await writer.wait_closed()
        return False, 0, 0
        
    except Exception as e:
        logging.debug(f"P2P check failed for {host}:{port} - {e}")
        return False, 0, 0

async def get_network_tip() -> int:
    """Fetch canonical network tip height from explorer API"""
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get("https://explorer.interchained.org/api/blocks/tip")
            if response.status_code == 200:
                tip_data = response.json()
                return tip_data.get("height", 0)
    except Exception as e:
        logging.debug(f"Failed to fetch network tip: {e}")
    return 0

async def get_points_config(db: RedisDB):
    """Get IGP configuration from Redis or return defaults"""
    config = await db.redis.hgetall("IGP:config")
    
    if not config:
        # Return defaults if not set
        return {
            "points_per_hour": 100.0,  # Base points for P2P-online nodes
            "uptime_bonus_enabled": True
        }
    
    return {
        "points_per_hour": float(config.get("points_per_hour", 100.0)),
        "uptime_bonus_enabled": config.get("uptime_bonus_enabled", "true") == "true"
    }

async def monitor_node(db: RedisDB, node, network_height: int = 0):
    import logging
    logger = logging.getLogger(__name__)
    
    # Check P2P connection and extract node height from handshake
    p2p_online, node_height, p2p_latency = await check_p2p_connection(node.p2p_host, node.p2p_port)
    
    # Use network_height passed from monitoring loop (already fetched once per cycle)
    
    # Determine sync status: node is synced if within 10 blocks of network tip
    is_synced = False
    if p2p_online and node_height > 0 and network_height > 0:
        is_synced = abs(node_height - network_height) <= 10
    
    # ACTIVE = P2P online, INACTIVE = P2P offline
    is_active = p2p_online
    
    status = NodeStatus(
        node_id=node.id,
        p2p_online=p2p_online,
        last_p2p_check=datetime.utcnow().isoformat(),
        node_height=node_height if p2p_online else None,
        network_height=network_height,
        is_synced=is_synced,
        is_active=is_active
    )
    
    await db.update_node_status(status)
    
    # Store heartbeat pattern for sparkline visualization
    timestamp = datetime.utcnow().isoformat()
    
    # Generate heartbeat pattern: beats when online, flatline when offline
    if p2p_online:
        # Heartbeat pattern: rest, spike up, spike down, small bump, rest
        heartbeat_pattern = [0, 0.3, 1, 0.2, 0.5, 0]
    else:
        # Flatline when offline
        heartbeat_pattern = [0, 0, 0, 0, 0, 0]
    
    # Store each point in the heartbeat pattern
    for val in heartbeat_pattern:
        await db.redis.lpush(f"uptime_heartbeat:{node.id}", f"{val}:{timestamp}")
    await db.redis.ltrim(f"uptime_heartbeat:{node.id}", 0, 59)
    
    # Only credit nodes that are ACTIVE (P2P online) AND NOT FLAGGED
    if p2p_online and not node.flagged:
        logger.info(f"[DEBUG] Node {node.node_name} (owner: {node.operator_username}) is P2P online and not flagged")
        # Track uptime/downtime for statistics
        await db.increment_uptime(node.id, "p2p")
        
        # Get uptime stats
        uptime, downtime = await db.get_uptime_stats(node.id, "p2p")
        total_checks = uptime + downtime
        uptime_pct = (uptime / total_checks * 100) if total_checks > 0 else 0
        
        # Get IGP configuration from Redis
        points_config = await get_points_config(db)
        
        # Calculate IGP per check cycle
        # Monitoring runs every 30 seconds = 120 times per hour
        points_per_hour = points_config["points_per_hour"]
        checks_per_hour = 3600 / settings.MONITORING_INTERVAL
        cycle_points = points_per_hour / checks_per_hour
        logger.info(f"[DEBUG] Base cycle_points for {node.operator_username}: {cycle_points:.6f} IGP")
        
        # Apply subscription boost if user has active subscription
        subscription = await db.get_subscription(node.operator_username)
        logger.info(f"[DEBUG] Subscription lookup for {node.operator_username}: found={subscription is not None}")
        if subscription:
            logger.info(f"[DEBUG] Subscription details: tier={subscription.tier_id}, is_active={subscription.is_active}, end_date={subscription.end_date}")
        if subscription and subscription.is_active:
            logger.info(f"[DEBUG] Subscription is_active=True for {node.operator_username}")
            # Check if subscription is not expired
            end_date = datetime.fromisoformat(subscription.end_date)
            now = datetime.utcnow()
            logger.info(f"[DEBUG] Date check: end_date={end_date}, now={now}, not_expired={end_date >= now}")
            if end_date >= now:
                logger.info(f"[DEBUG] Subscription not expired, getting tier {subscription.tier_id}")
                # Get tier to get boost percentage
                tier = await db.get_subscription_tier(subscription.tier_id)
                logger.info(f"[DEBUG] Tier lookup result: {tier is not None}")
                if tier:
                    logger.info(f"[DEBUG] Tier details: name={tier.name}, boost={tier.points_boost_percentage}%")
                    base_points = cycle_points
                    boost_multiplier = 1 + (tier.points_boost_percentage / 100)
                    cycle_points = cycle_points * boost_multiplier
                    logger.info(f"✓ Applied {tier.points_boost_percentage}% subscription boost to {node.operator_username} ({tier.name}): {base_points:.6f} → {cycle_points:.6f} IGP")
                else:
                    logger.warning(f"[DEBUG] Tier {subscription.tier_id} not found!")
            else:
                logger.info(f"[DEBUG] Subscription expired for {node.operator_username}")
        else:
            if subscription:
                logger.info(f"[DEBUG] Subscription exists but is_active={subscription.is_active}")
            else:
                logger.info(f"[DEBUG] No subscription found for {node.operator_username}")
        
        # Add to node's accumulated IGP
        await db.add_cycle_points(node.id, node.operator_username, cycle_points)
        
        # Get current points to preserve uptime_bonus
        current_points = await db.get_node_points(node.id)
        
        # Preserve existing uptime_bonus (it will be accumulated by calculate_uptime_bonus later)
        current_uptime_bonus = current_points.uptime_bonus if current_points else 0.0
        
        IGP = NodePoints(
            node_id=node.id,
            operator_username=node.operator_username,
            total_points=current_points.total_points if current_points else cycle_points,
            uptime_percentage=uptime_pct,
            uptime_bonus=current_uptime_bonus
        )
        
        await db.update_node_points(IGP)
    else:
        # Node is INACTIVE (P2P offline) - no IGP awarded, just track downtime
        await db.increment_downtime(node.id, "p2p")

async def update_pool_total_points(db: RedisDB):
    pool = await db.get_pool_balance()
    if pool:
        all_points = await db.get_all_node_points()
        all_nodes = await db.get_all_nodes()
        
        # Get flagged node IDs to exclude them from total IGP
        flagged_node_ids = {node.id for node in all_nodes if node.flagged}
        
        # Only count IGP from non-flagged nodes
        total_node_points = sum(
            p.total_points for p in all_points 
            if p.node_id not in flagged_node_ids
        )
        
        pool.total_node_points = total_node_points
        await db.set_pool_balance(pool)

async def calculate_uptime_bonus(db: RedisDB):
    """Calculate and award bonus IGP based on uptime ratio vs best node"""
    # Check if uptime bonus is enabled
    points_config = await get_points_config(db)
    if not points_config["uptime_bonus_enabled"]:
        return
    
    nodes = await db.get_all_nodes()
    if not nodes:
        return
    
    # Get uptime for all P2P ONLINE non-flagged nodes
    node_uptimes = []
    for node in nodes:
        # Check runtime P2P online status, not just registration status
        node_status = await db.get_node_status(node.id)
        if node_status and node_status.p2p_online and not node.flagged:
            uptime, downtime = await db.get_uptime_stats(node.id, "p2p")
            node_uptimes.append((node, uptime))
    
    if not node_uptimes:
        return
    
    # Find longest uptime
    max_uptime = max(uptime for _, uptime in node_uptimes)
    
    if max_uptime == 0:
        return
    
    # Award bonus based on uptime ratio
    for node, uptime in node_uptimes:
        if uptime > 0:
            # Uptime ratio bonus: proportional to uptime ratio
            uptime_ratio = uptime / max_uptime
            bonus_points = points_config["points_per_hour"] * uptime_ratio * 0.1 / 120  # Per check cycle
            
            # Add bonus to total points
            await db.add_cycle_points(node.id, node.operator_username, bonus_points)
            
            # Also track the bonus separately for UI display
            current_points = await db.get_node_points(node.id)
            if current_points:
                current_points.uptime_bonus += bonus_points
                await db.update_node_points(current_points)

async def calculate_referral_bonus(db: RedisDB):
    """Award 10% referral bonus to referrers based on their referrals' CYCLE IGP (not total)"""
    import logging
    logger = logging.getLogger(__name__)
    
    # Get all users
    users = await db.get_all_users()
    
    # Track referral bonuses
    referral_bonuses = {}
    
    for user in users:
        # Skip if user has no referrer
        if not user.referred_by:
            continue
        
        # Get all nodes owned by this user
        user_nodes = await db.get_operator_nodes(user.username)
        
        # Calculate IGP earned in THIS cycle only (exclude flagged nodes)
        cycle_points_earned = 0
        node_count = 0
        for node in user_nodes:
            # Skip flagged nodes - they don't earn points and don't contribute to referral bonuses
            if node.flagged:
                logger.info(f"[DEBUG] Skipping flagged node {node.node_name} for {user.username}")
                continue
            # Get current IGP
            node_points = await db.get_node_points(node.id)
            if not node_points:
                logger.info(f"[DEBUG] No points found for node {node.node_name} (user: {user.username})")
                continue
            
            # Get last recorded total IGP for this node
            last_total_key = f"last_total_points:{node.id}"
            last_total_str = await db.redis.get(last_total_key)
            last_total = float(last_total_str) if last_total_str else 0
            
            # Calculate delta (IGP earned in this cycle)
            points_delta = node_points.total_points - last_total
            
            logger.info(f"[DEBUG] Node {node.node_name} (user: {user.username}): current={node_points.total_points:.6f}, last={last_total:.6f}, delta={points_delta:.6f}")
            
            if points_delta > 0:
                cycle_points_earned += points_delta
                node_count += 1
            
            # Update last total for next cycle
            await db.redis.set(last_total_key, str(node_points.total_points))
        
        logger.info(f"[DEBUG] User {user.username}: {node_count} nodes contributed {cycle_points_earned:.6f} total IGP")
        
        # If user earned IGP this cycle, give 10% to their referrer as bonus
        if cycle_points_earned > 0:
            bonus_points = cycle_points_earned * 0.1
            logger.info(f"[DEBUG] User {user.username} earned {cycle_points_earned:.6f} IGP this cycle → {bonus_points:.6f} IGP bonus for referrer {user.referred_by}")
            
            # Track bonus for referrer
            if user.referred_by not in referral_bonuses:
                referral_bonuses[user.referred_by] = 0
            referral_bonuses[user.referred_by] += bonus_points
    
    # Get referral bonus percentage from config (default 10%)
    points_config = await db.get_points_config()
    referral_bonus_pct = points_config.get("referral_bonus_percentage", 10.0) / 100.0
    
    # Award referral bonuses by adding to referrer's first node or creating a virtual bonus
    # BUT ONLY if the referrer has an active premium subscription
    for referrer_username, raw_bonus_points in referral_bonuses.items():
        # Apply configurable percentage
        bonus_points = raw_bonus_points * (referral_bonus_pct / 0.1)  # Adjust from default 10%
        
        # Get referrer's user object to verify they exist
        referrer_user = await db.get_user(referrer_username)
        
        if not referrer_user:
            continue
        
        # Check if referrer has active premium subscription
        # Subscription data is stored separately in Redis
        has_premium = False
        subscription = await db.get_subscription(referrer_username)
        
        if subscription and subscription.is_active:
            # Check if subscription tier is premium (not FREE)
            if subscription.tier_id and subscription.tier_id.upper() != 'FREE':
                # Check if subscription is not expired
                if subscription.end_date:
                    from datetime import datetime
                    if datetime.fromisoformat(subscription.end_date) > datetime.utcnow():
                        has_premium = True
        
        # Only award bonus if referrer has premium subscription
        if not has_premium:
            logger.info(f"[DEBUG] Skipped {bonus_points:.6f} IGP referral bonus for {referrer_username} - no active premium subscription")
            continue
        
        # Get referrer's nodes
        referrer_nodes = await db.get_operator_nodes(referrer_username)
        
        if referrer_nodes:
            # Add bonus to their first node as "referral bonus IGP"
            first_node = referrer_nodes[0]
            await db.add_cycle_points(first_node.id, referrer_username, bonus_points)
            logger.info(f"✓ Awarded {bonus_points:.6f} IGP referral bonus ({points_config.get('referral_bonus_percentage', 10.0)}%) to {referrer_username} (premium subscriber)")
        else:
            logger.info(f"[DEBUG] Referrer {referrer_username} has no nodes to receive {bonus_points:.6f} IGP bonus")

async def initialize_payout_cycle(db: RedisDB):
    """Initialize payout cycle if not set"""
    cycle_start = await db.get_payout_cycle_start()
    if not cycle_start:
        await db.set_payout_cycle_start(datetime.utcnow().isoformat())
        print(f"✓ Initialized 24-hour payout cycle at {datetime.utcnow().isoformat()}", flush=True)

async def start_monitoring(redis_client):
    import logging
    logger = logging.getLogger(__name__)
    logger.setLevel(logging.INFO)
    
    db = RedisDB(redis_client)
    
    # Initialize payout cycle
    await initialize_payout_cycle(db)
    logger.info("✓ Node monitoring system started")
    print("✓ Node monitoring system started", flush=True)
    
    while True:
        try:
            nodes = await db.get_all_nodes()
            
            if nodes:
                logger.info(f"Monitoring {len(nodes)} nodes...")
                
                # Get total IGP before this cycle
                all_points_before = await db.get_all_node_points()
                total_igp_before = sum(p.total_points for p in all_points_before)
                
                # Fetch network tip height once per cycle (not per node!)
                network_height = await get_network_tip()
                logger.info(f"Network tip height: {network_height}")
                
                # Run monitoring tasks - pass network_height to all nodes
                tasks = [monitor_node(db, node, network_height) for node in nodes if node.is_active]
                results = await asyncio.gather(*tasks, return_exceptions=True)
                
                # Log any exceptions from monitoring tasks
                for i, result in enumerate(results):
                    if isinstance(result, Exception):
                        node_name = nodes[i].node_name if i < len(nodes) else f"Node #{i}"
                        logger.error(f"Error monitoring {node_name}: {result}", exc_info=result)
                
                # Calculate uptime bonus
                await calculate_uptime_bonus(db)
                
                # Calculate referral bonuses (10% of referrals' IGP)
                await calculate_referral_bonus(db)
                
                await update_pool_total_points(db)
                
                # Get total IGP after this cycle
                all_points_after = await db.get_all_node_points()
                total_igp_after = sum(p.total_points for p in all_points_after)
                
                # Calculate IGP earned this cycle and add to historical total
                igp_earned_this_cycle = total_igp_after - total_igp_before
                if igp_earned_this_cycle > 0:
                    await db.increment_historical_igp(igp_earned_this_cycle)
                    logger.info(f"✓ Added {igp_earned_this_cycle:.2f} IGP to historical total")
            
            await asyncio.sleep(settings.MONITORING_INTERVAL)
        except asyncio.CancelledError:
            logger.info("Monitoring cancelled")
            break
        except Exception as e:
            logger.error(f"Monitoring error: {e}", exc_info=True)
            print(f"❌ Monitoring error: {e}", flush=True)
            await asyncio.sleep(settings.MONITORING_INTERVAL)
