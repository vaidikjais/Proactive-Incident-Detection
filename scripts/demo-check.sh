#!/bin/bash

# Demo Check Script for Proactive Incident Detection
# This script validates that all services are running and accessible

set -e

echo "🔍 Proactive Incident Detection - Demo Check"
echo "============================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Service URLs
EVENT_SIMULATOR_URL="http://localhost:3001/health"
STREAM_AGGREGATOR_URL="http://localhost:3002/health"
REASONER_URL="http://localhost:5000/health"
WORKFLOW_URL="http://localhost:3003/health"
FRONTEND_URL="http://localhost:3000"

# Function to check service health
check_service() {
    local name=$1
    local url=$2
    local timeout=${3:-5}
    
    echo -n "Checking $name... "
    
    if curl -s --max-time $timeout "$url" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PASS${NC}"
        return 0
    else
        echo -e "${RED}✗ FAIL${NC}"
        return 1
    fi
}

# Function to check if port is in use
check_port() {
    local port=$1
    local service=$2
    
    echo -n "Checking port $port ($service)... "
    
    if lsof -i :$port > /dev/null 2>&1; then
        echo -e "${GREEN}✓ IN USE${NC}"
        return 0
    else
        echo -e "${RED}✗ NOT IN USE${NC}"
        return 1
    fi
}

echo -e "\n${BLUE}1. Checking Service Health Endpoints${NC}"
echo "----------------------------------------"

# Check backend services
check_service "Event Simulator" "$EVENT_SIMULATOR_URL"
EVENT_SIMULATOR_OK=$?

check_service "Stream Aggregator" "$STREAM_AGGREGATOR_URL"
STREAM_AGGREGATOR_OK=$?

check_service "Reasoner" "$REASONER_URL"
REASONER_OK=$?

check_service "Workflow Stub" "$WORKFLOW_URL"
WORKFLOW_OK=$?

check_service "Frontend" "$FRONTEND_URL"
FRONTEND_OK=$?

echo -e "\n${BLUE}2. Checking Port Usage${NC}"
echo "------------------------"

# Check if ports are in use (alternative check)
check_port "3001" "Event Simulator"
check_port "3002" "Stream Aggregator"
check_port "5000" "Reasoner"
check_port "3003" "Workflow Stub"
check_port "3000" "Frontend"

echo -e "\n${BLUE}3. Testing API Endpoints${NC}"
echo "----------------------------"

# Test specific endpoints
echo -n "Testing Event Simulator demo endpoint... "
if curl -s -X POST "$EVENT_SIMULATOR_URL" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${YELLOW}⚠ PARTIAL${NC} (POST not supported on /health)"
fi

echo -n "Testing Stream Aggregator status... "
if curl -s "$STREAM_AGGREGATOR_URL" | grep -q "ok" 2>/dev/null; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
fi

echo -n "Testing Reasoner decisions endpoint... "
if curl -s "http://localhost:5000/decisions" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
fi

echo -e "\n${BLUE}4. Summary${NC}"
echo "=========="

TOTAL_SERVICES=5
PASSED_SERVICES=0

if [ $EVENT_SIMULATOR_OK -eq 0 ]; then ((PASSED_SERVICES++)); fi
if [ $STREAM_AGGREGATOR_OK -eq 0 ]; then ((PASSED_SERVICES++)); fi
if [ $REASONER_OK -eq 0 ]; then ((PASSED_SERVICES++)); fi
if [ $WORKFLOW_OK -eq 0 ]; then ((PASSED_SERVICES++)); fi
if [ $FRONTEND_OK -eq 0 ]; then ((PASSED_SERVICES++)); fi

echo "Services Running: $PASSED_SERVICES/$TOTAL_SERVICES"

if [ $PASSED_SERVICES -eq $TOTAL_SERVICES ]; then
    echo -e "\n${GREEN}🎉 ALL SERVICES RUNNING - DEMO READY!${NC}"
    echo -e "\n${BLUE}Demo Instructions:${NC}"
    echo "1. Open http://localhost:3000 in your browser"
    echo "2. Click 'Go to Live Demo' to access the Agent Dashboard"
    echo "3. Click 'Start Simulation' to begin anomaly detection"
    echo "4. Watch the real-time chart, decisions, and WhatsApp mock"
    echo "5. Click 'Stop Simulation' to end the demo"
    exit 0
elif [ $PASSED_SERVICES -ge 3 ]; then
    echo -e "\n${YELLOW}⚠ PARTIAL SETUP - Some services are running${NC}"
    echo "You can still test the frontend, but some features may not work."
    echo "Check the failed services above and restart them."
    exit 1
else
    echo -e "\n${RED}❌ DEMO NOT READY - Most services are down${NC}"
    echo -e "\n${BLUE}To start the demo:${NC}"
    echo "1. Start backend services:"
    echo "   - Event Simulator: cd backend/event-simulator && npm run dev"
    echo "   - Stream Aggregator: cd backend/stream-aggregator && npm run dev"
    echo "   - Reasoner: cd backend/reasoner && python -m src.main"
    echo "   - Workflow Stub: cd backend/workflow-stub && npm run dev"
    echo "2. Start frontend: npm run dev"
    echo "3. Run this script again: ./scripts/demo-check.sh"
    exit 1
fi
