#!/bin/bash

# Proactive Incident Detection & Advisory - Development Startup Script
# This script starts all backend microservices and the frontend in parallel

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[SETUP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if a port is in use
port_in_use() {
    lsof -i :$1 >/dev/null 2>&1
}

# Function to wait for a service to be ready
wait_for_service() {
    local url=$1
    local service_name=$2
    local max_attempts=30
    local attempt=1

    print_status "Waiting for $service_name to be ready..."
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s "$url" >/dev/null 2>&1; then
            print_success "$service_name is ready!"
            return 0
        fi
        
        echo -n "."
        sleep 1
        attempt=$((attempt + 1))
    done
    
    print_warning "$service_name may not be ready yet (timeout after $max_attempts seconds)"
    return 1
}

# Function to cleanup background processes
cleanup() {
    print_status "Shutting down all services..."
    
    # Kill all background processes
    jobs -p | xargs -r kill 2>/dev/null || true
    
    # Wait a moment for graceful shutdown
    sleep 2
    
    # Force kill if still running
    jobs -p | xargs -r kill -9 2>/dev/null || true
    
    print_success "All services stopped"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

print_status "🚀 Starting Proactive Incident Detection & Advisory System"
echo "================================================================"

# Check prerequisites
print_status "Checking prerequisites..."

if ! command_exists node; then
    print_error "Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
fi

if ! command_exists npm; then
    print_error "npm is not installed. Please install npm and try again."
    exit 1
fi

if ! command_exists python3; then
    print_error "Python 3 is not installed. Please install Python 3.10+ and try again."
    exit 1
fi

if ! command_exists pip; then
    print_error "pip is not installed. Please install pip and try again."
    exit 1
fi

print_success "All prerequisites are installed"

# Check if ports are available
print_status "Checking port availability..."

ports=(3000 3001 3002 3003 5000 8000)
for port in "${ports[@]}"; do
    if port_in_use $port; then
        print_warning "Port $port is already in use. You may need to stop existing services."
    fi
done

# Install dependencies if needed
print_status "Installing dependencies..."

# Frontend dependencies
if [ ! -d "node_modules" ]; then
    print_status "Installing frontend dependencies..."
    npm install
fi

# Backend dependencies
for service in event-simulator stream-aggregator workflow-stub; do
    if [ ! -d "backend/$service/node_modules" ]; then
        print_status "Installing dependencies for $service..."
        cd "backend/$service"
        npm install
        cd ../..
    fi
done

# Python dependencies
for service in reasoner; do
    if [ -f "backend/$service/requirements.txt" ]; then
        print_status "Installing Python dependencies for $service..."
        cd "backend/$service"
        pip install -r requirements.txt
        cd ../..
    fi
done

print_success "All dependencies are installed"

# Create ML service if it doesn't exist
if [ ! -d "backend/ml-service" ]; then
    print_status "Creating ML service stub..."
    mkdir -p backend/ml-service/src
    cat > backend/ml-service/requirements.txt << EOF
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
EOF
    
    cat > backend/ml-service/src/api.py << 'EOF'
from fastapi import FastAPI
from pydantic import BaseModel
import random

app = FastAPI(title="ML Service", version="1.0.0")

class Features(BaseModel):
    total_txns: int
    failure_rate: float
    avg_latency_ms: float
    p95_latency_ms: float
    error_code_counts: dict
    error_code_entropy: float
    unique_customers: int

@app.get("/health")
async def health():
    return {"ok": True, "service": "ml-service"}

@app.post("/score")
async def score(features: Features):
    # Simple ML scoring logic for demo
    base_score = features.failure_rate * 0.4 + (features.p95_latency_ms / 5000) * 0.3 + features.error_code_entropy * 0.3
    # Add some randomness for demo purposes
    score = min(1.0, max(0.0, base_score + random.uniform(-0.1, 0.1)))
    return {"score": score}
EOF
    
    cd backend/ml-service
    pip install -r requirements.txt
    cd ../..
    print_success "ML service created and dependencies installed"
fi

# Create logs and pids directories
mkdir -p logs .pids

# Start services in background
print_status "Starting backend services..."

# Start Event Simulator (port 3001)
print_status "Starting Event Simulator on port 3001..."
(cd backend/event-simulator && npm run dev > ../../logs/event-simulator.log 2>&1) &
EVENT_SIMULATOR_PID=$!
echo $EVENT_SIMULATOR_PID > .pids/event-simulator.pid

# Start Stream Aggregator (port 3002)
print_status "Starting Stream Aggregator on port 3002..."
(cd backend/stream-aggregator && npm run dev > ../../logs/stream-aggregator.log 2>&1) &
STREAM_AGGREGATOR_PID=$!
echo $STREAM_AGGREGATOR_PID > .pids/stream-aggregator.pid

# Start Workflow Stub (port 3003)
print_status "Starting Workflow Stub on port 3003..."
(cd backend/workflow-stub && node server.js > ../../logs/workflow-stub.log 2>&1) &
WORKFLOW_STUB_PID=$!
echo $WORKFLOW_STUB_PID > .pids/workflow-stub.pid

# Start ML Service (port 8000)
print_status "Starting ML Service on port 8000..."
(cd backend/ml-service && uvicorn src.api:app --host 0.0.0.0 --port 8000 --reload > ../../logs/ml-service.log 2>&1) &
ML_SERVICE_PID=$!
echo $ML_SERVICE_PID > .pids/ml-service.pid

# Start Reasoner (port 5000)
print_status "Starting Reasoner on port 5000..."
(cd backend/reasoner && python -m src.main > ../../logs/reasoner.log 2>&1) &
REASONER_PID=$!
echo $REASONER_PID > .pids/reasoner.pid

# Wait for backend services to be ready
print_status "Waiting for backend services to start..."

wait_for_service "http://localhost:3001/health" "Event Simulator" &
wait_for_service "http://localhost:3002/health" "Stream Aggregator" &
wait_for_service "http://localhost:3003/health" "Workflow Stub" &
wait_for_service "http://localhost:8000/health" "ML Service" &
wait_for_service "http://localhost:5000/health" "Reasoner" &

# Wait for all background wait processes to complete
wait

print_success "All backend services are running!"

# Start Frontend (port 3000)
print_status "Starting Frontend on port 3000..."
npm run dev > logs/frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > .pids/frontend.pid

# Wait for frontend to be ready
wait_for_service "http://localhost:3000" "Frontend"

print_success "All services are running!"

# Display service status
echo ""
echo "================================================================"
print_success "🚀 All services running! Open http://localhost:3000 to view the demo."
echo "================================================================"
echo ""
echo "Service Status:"
echo "  📊 Frontend:        http://localhost:3000"
echo "  🔄 Event Simulator: http://localhost:3001"
echo "  📈 Stream Aggregator: http://localhost:3002"
echo "  🎫 Workflow Stub:   http://localhost:3003"
echo "  🤖 Reasoner:        http://localhost:5000"
echo "  🧠 ML Service:      http://localhost:8000"
echo ""
echo "Logs are available in the 'logs/' directory:"
echo "  - logs/frontend.log"
echo "  - logs/event-simulator.log"
echo "  - logs/stream-aggregator.log"
echo "  - logs/workflow-stub.log"
echo "  - logs/ml-service.log"
echo "  - logs/reasoner.log"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Keep script running and show logs
tail -f logs/*.log
