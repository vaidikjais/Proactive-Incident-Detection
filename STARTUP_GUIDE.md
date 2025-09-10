# 🚀 Proactive Incident Detection - Startup Guide

This guide will help you get the entire "Proactive Incident Detection & Advisory" system running with a single command for your hackathon demo.

## 🎯 Quick Start

### Option 1: One Command (Recommended)

```bash
npm run dev-all
```

### Option 2: Manual Script Execution

```bash
# On macOS/Linux
./dev.sh

# On Windows (PowerShell)
.\dev.ps1
```

## 🏗️ What Gets Started

The startup scripts will launch all these services in parallel:

| Service               | Port | Technology     | Purpose                              |
| --------------------- | ---- | -------------- | ------------------------------------ |
| **Event Simulator**   | 3001 | Node.js        | Generates transaction events         |
| **Stream Aggregator** | 3002 | Node.js        | Processes events & detects anomalies |
| **Workflow Stub**     | 3003 | Node.js        | Manages incidents & notifications    |
| **ML Service**        | 8000 | Python FastAPI | ML scoring (stub)                    |
| **Reasoner**          | 5000 | Python FastAPI | AI-powered incident reasoning        |
| **Frontend**          | 3000 | Next.js        | Web dashboard                        |

## 📋 Prerequisites

### Required Software

- **Node.js** (v16 or higher)
- **npm** (comes with Node.js)
- **Python** (3.10 or higher)
- **pip** (Python package manager)

### Check Prerequisites

```bash
node --version    # Should be v16+
npm --version     # Should be v8+
python3 --version # Should be 3.10+
pip3 --version    # Should be available
```

## 🔧 Installation

### 1. Install Frontend Dependencies

```bash
npm install
```

### 2. Install Backend Dependencies

The startup scripts will automatically install dependencies for each service, but you can also install them manually:

```bash
# Event Simulator
cd backend/event-simulator && npm install && cd ../..

# Stream Aggregator
cd backend/stream-aggregator && npm install && cd ../..

# Workflow Stub
cd backend/workflow-stub && npm install && cd ../..

# Reasoner (Python)
cd backend/reasoner && pip3 install -r requirements.txt && cd ../..

# ML Service (Python)
cd backend/ml-service && pip3 install -r requirements.txt && cd ../..
```

## 🚀 Running the System

### Start Everything

```bash
npm run dev-all
```

### What Happens

1. **Prerequisites Check**: Verifies Node.js, npm, Python, and pip are installed
2. **Port Check**: Ensures ports 3000-3003, 5000, and 8000 are available
3. **Dependency Installation**: Installs missing dependencies for each service
4. **Service Startup**: Starts all backend services in parallel
5. **Health Checks**: Waits for services to become healthy
6. **Frontend Launch**: Starts the Next.js development server
7. **Success Message**: Shows the demo URL

### Expected Output

```
🚀 Starting Proactive Incident Detection System...

[INFO] Checking prerequisites...
[SUCCESS] Node.js v18.17.0 found
[SUCCESS] npm v9.6.7 found
[SUCCESS] Python 3.11.0 found
[SUCCESS] pip 23.2.1 found

[INFO] Checking port availability...
[SUCCESS] Port 3000 is available
[SUCCESS] Port 3001 is available
[SUCCESS] Port 3002 is available
[SUCCESS] Port 3003 is available
[SUCCESS] Port 5000 is available
[SUCCESS] Port 8000 is available

[INFO] Installing dependencies...
[SUCCESS] Frontend dependencies installed
[SUCCESS] Event Simulator dependencies installed
[SUCCESS] Stream Aggregator dependencies installed
[SUCCESS] Workflow Stub dependencies installed
[SUCCESS] Reasoner dependencies installed
[SUCCESS] ML Service dependencies installed

[INFO] Starting backend services...
[SUCCESS] Event Simulator started (PID: 12345)
[SUCCESS] Stream Aggregator started (PID: 12346)
[SUCCESS] Workflow Stub started (PID: 12347)
[SUCCESS] ML Service started (PID: 12348)
[SUCCESS] Reasoner started (PID: 12349)

[INFO] Waiting for services to be ready...
[SUCCESS] Event Simulator is healthy
[SUCCESS] Stream Aggregator is healthy
[SUCCESS] Workflow Stub is healthy
[SUCCESS] ML Service is healthy
[SUCCESS] Reasoner is healthy

[INFO] Starting frontend...
[SUCCESS] Frontend started (PID: 12350)

🚀 All services running! Open http://localhost:3000 to view the demo.
```

## 🎮 Demo Flow

1. **Open the Demo**: Go to http://localhost:3000
2. **Landing Page**: View the KPI metrics and click "Go to Live Demo"
3. **Agent Dashboard**: Click "Start Simulation" to begin anomaly detection
4. **Watch the Magic**:
   - Real-time chart shows transaction latency
   - Incidents are automatically created
   - AI reasoning provides decisions
   - WhatsApp-style notifications appear
5. **Stop Simulation**: Click "Stop Simulation" to end the demo

## 🛠️ Troubleshooting

### Common Issues

#### Port Already in Use

```bash
# Kill processes on specific ports
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9
lsof -ti:3002 | xargs kill -9
lsof -ti:3003 | xargs kill -9
lsof -ti:5000 | xargs kill -9
lsof -ti:8000 | xargs kill -9
```

#### Python Dependencies Issues

```bash
# Install Python dependencies manually
cd backend/reasoner
pip3 install -r requirements.txt

cd ../ml-service
pip3 install -r requirements.txt
```

#### Node.js Dependencies Issues

```bash
# Clear npm cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Service Health Checks

You can manually check if services are running:

```bash
# Check Event Simulator
curl http://localhost:3001/health

# Check Stream Aggregator
curl http://localhost:3002/status

# Check Workflow Stub
curl http://localhost:3003/health

# Check ML Service
curl http://localhost:8000/health

# Check Reasoner
curl http://localhost:5000/health
```

### Logs

Service logs are stored in the `logs/` directory:

- `logs/event-simulator.log`
- `logs/stream-aggregator.log`
- `logs/workflow-stub.log`
- `logs/ml-service.log`
- `logs/reasoner.log`
- `logs/frontend.log`

## 🛑 Stopping the System

### Graceful Shutdown

Press `Ctrl+C` in the terminal where you ran `npm run dev-all`. The script will:

1. Stop the frontend
2. Stop all backend services
3. Clean up process IDs
4. Show a shutdown message

### Force Stop

If graceful shutdown doesn't work:

```bash
# Kill all processes
pkill -f "event-simulator"
pkill -f "stream-aggregator"
pkill -f "workflow-stub"
pkill -f "ml-service"
pkill -f "reasoner"
pkill -f "next dev"
```

## 🔧 Configuration

### Environment Variables

You can customize the system by setting environment variables:

```bash
# Frontend
export NEXT_PUBLIC_WS_URL=ws://localhost:3001/ws
export NEXT_PUBLIC_WORKFLOW_BASE=http://localhost:3003
export NEXT_PUBLIC_REASONER_BASE=http://localhost:5000

# Backend
export REASONER_URL=http://localhost:5000/reason
export WORKFLOW_URL=http://localhost:3003/incidents
export ML_URL=http://localhost:8000/score
```

### Service Configuration

Each service has its own configuration:

- **Event Simulator**: `backend/event-simulator/src/config.js`
- **Stream Aggregator**: `backend/stream-aggregator/src/config.js`
- **Reasoner**: `backend/reasoner/src/config.py`
- **ML Service**: `backend/ml-service/src/api.py`

## 🧪 Testing

### Run Tests

```bash
# Frontend tests
npm test

# Backend tests
cd backend/event-simulator && npm test
cd backend/stream-aggregator && npm test
cd backend/reasoner && python -m pytest
```

### Test Setup

```bash
# Verify the setup
node scripts/test-setup.js
```

## 📚 Additional Resources

- **Main README**: [README.md](./README.md)
- **Demo Instructions**: [DEMO_INSTRUCTIONS.md](./DEMO_INSTRUCTIONS.md)
- **API Documentation**: Check individual service READMEs in `backend/*/README.md`

## 🆘 Support

If you encounter issues:

1. **Check the logs** in the `logs/` directory
2. **Verify prerequisites** are installed correctly
3. **Check port availability** (ports 3000-3003, 5000, 8000)
4. **Run the test script** to verify setup
5. **Check service health** endpoints manually

## 🎉 Success!

Once everything is running, you should see:

- ✅ All services started successfully
- ✅ Health checks passing
- ✅ Frontend accessible at http://localhost:3000
- ✅ Real-time anomaly detection working
- ✅ AI-powered incident reasoning active
- ✅ WhatsApp-style notifications appearing

**Happy demoing! 🚀**
