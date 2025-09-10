# Proactive Incident Detection & Advisory - Development Startup Script (PowerShell)
# This script starts all backend microservices and the frontend in parallel

param(
    [switch]$SkipDependencies
)

# Set error action preference
$ErrorActionPreference = "Stop"

# Function to print colored output
function Write-Status {
    param([string]$Message)
    Write-Host "[SETUP] $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor Green
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

# Function to check if a command exists
function Test-Command {
    param([string]$Command)
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

# Function to check if a port is in use
function Test-Port {
    param([int]$Port)
    try {
        $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        return $connection -ne $null
    }
    catch {
        return $false
    }
}

# Function to wait for a service to be ready
function Wait-ForService {
    param(
        [string]$Url,
        [string]$ServiceName,
        [int]$MaxAttempts = 30
    )
    
    Write-Status "Waiting for $ServiceName to be ready..."
    
    for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
        try {
            $response = Invoke-WebRequest -Uri $Url -TimeoutSec 1 -ErrorAction SilentlyContinue
            if ($response.StatusCode -eq 200) {
                Write-Success "$ServiceName is ready!"
                return $true
            }
        }
        catch {
            # Service not ready yet
        }
        
        Write-Host "." -NoNewline
        Start-Sleep -Seconds 1
    }
    
    Write-Warning "$ServiceName may not be ready yet (timeout after $MaxAttempts seconds)"
    return $false
}

# Function to cleanup background processes
function Stop-AllServices {
    Write-Status "Shutting down all services..."
    
    # Stop all background jobs
    Get-Job | Stop-Job -PassThru | Remove-Job -Force
    
    # Kill processes by PID if they exist
    if (Test-Path ".pids") {
        Get-ChildItem ".pids\*.pid" | ForEach-Object {
            $pid = Get-Content $_.FullName -ErrorAction SilentlyContinue
            if ($pid) {
                try {
                    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
                }
                catch {
                    # Process may already be stopped
                }
            }
        }
    }
    
    Write-Success "All services stopped"
}

# Set up cleanup on script exit
$null = Register-EngineEvent -SourceIdentifier PowerShell.Exiting -Action {
    Stop-AllServices
}

Write-Status "🚀 Starting Proactive Incident Detection & Advisory System"
Write-Host "================================================================"

# Check prerequisites
Write-Status "Checking prerequisites..."

if (-not (Test-Command "node")) {
    Write-Error "Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
}

if (-not (Test-Command "npm")) {
    Write-Error "npm is not installed. Please install npm and try again."
    exit 1
}

if (-not (Test-Command "python")) {
    Write-Error "Python is not installed. Please install Python 3.10+ and try again."
    exit 1
}

if (-not (Test-Command "pip")) {
    Write-Error "pip is not installed. Please install pip and try again."
    exit 1
}

Write-Success "All prerequisites are installed"

# Check if ports are available
Write-Status "Checking port availability..."

$ports = @(3000, 3001, 3002, 3003, 5000, 8000)
foreach ($port in $ports) {
    if (Test-Port $port) {
        Write-Warning "Port $port is already in use. You may need to stop existing services."
    }
}

# Install dependencies if needed
if (-not $SkipDependencies) {
    Write-Status "Installing dependencies..."
    
    # Frontend dependencies
    if (-not (Test-Path "node_modules")) {
        Write-Status "Installing frontend dependencies..."
        npm install
    }
    
    # Backend dependencies
    $services = @("event-simulator", "stream-aggregator", "workflow-stub")
    foreach ($service in $services) {
        if (-not (Test-Path "backend\$service\node_modules")) {
            Write-Status "Installing dependencies for $service..."
            Push-Location "backend\$service"
            npm install
            Pop-Location
        }
    }
    
    # Python dependencies
    if (Test-Path "backend\reasoner\requirements.txt") {
        Write-Status "Installing Python dependencies for reasoner..."
        Push-Location "backend\reasoner"
        pip install -r requirements.txt
        Pop-Location
    }
    
    Write-Success "All dependencies are installed"
}

# Create ML service if it doesn't exist
if (-not (Test-Path "backend\ml-service")) {
    Write-Status "Creating ML service stub..."
    New-Item -ItemType Directory -Path "backend\ml-service\src" -Force | Out-Null
    
    @"
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
"@ | Out-File -FilePath "backend\ml-service\requirements.txt" -Encoding UTF8
    
    @"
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
"@ | Out-File -FilePath "backend\ml-service\src\api.py" -Encoding UTF8
    
    Push-Location "backend\ml-service"
    pip install -r requirements.txt
    Pop-Location
    Write-Success "ML service created and dependencies installed"
}

# Create logs and pids directories
New-Item -ItemType Directory -Path "logs" -Force | Out-Null
New-Item -ItemType Directory -Path ".pids" -Force | Out-Null

# Start services in background
Write-Status "Starting backend services..."

# Start Event Simulator (port 3001)
Write-Status "Starting Event Simulator on port 3001..."
$eventSimulatorJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD
    Push-Location "backend\event-simulator"
    npm run dev
    Pop-Location
}

# Start Stream Aggregator (port 3002)
Write-Status "Starting Stream Aggregator on port 3002..."
$streamAggregatorJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD
    Push-Location "backend\stream-aggregator"
    npm run dev
    Pop-Location
}

# Start Workflow Stub (port 3003)
Write-Status "Starting Workflow Stub on port 3003..."
$workflowStubJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD
    Push-Location "backend\workflow-stub"
    node server.js
    Pop-Location
}

# Start ML Service (port 8000)
Write-Status "Starting ML Service on port 8000..."
$mlServiceJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD
    Push-Location "backend\ml-service"
    uvicorn src.api:app --host 0.0.0.0 --port 8000 --reload
    Pop-Location
}

# Start Reasoner (port 5000)
Write-Status "Starting Reasoner on port 5000..."
$reasonerJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD
    Push-Location "backend\reasoner"
    python -m src.main
    Pop-Location
}

# Wait for backend services to be ready
Write-Status "Waiting for backend services to start..."

$waitJobs = @()
$waitJobs += Start-Job -ScriptBlock { Wait-ForService "http://localhost:3001/health" "Event Simulator" }
$waitJobs += Start-Job -ScriptBlock { Wait-ForService "http://localhost:3002/health" "Stream Aggregator" }
$waitJobs += Start-Job -ScriptBlock { Wait-ForService "http://localhost:3003/health" "Workflow Stub" }
$waitJobs += Start-Job -ScriptBlock { Wait-ForService "http://localhost:8000/health" "ML Service" }
$waitJobs += Start-Job -ScriptBlock { Wait-ForService "http://localhost:5000/health" "Reasoner" }

# Wait for all wait jobs to complete
$waitJobs | Wait-Job | Out-Null
$waitJobs | Remove-Job

Write-Success "All backend services are running!"

# Start Frontend (port 3000)
Write-Status "Starting Frontend on port 3000..."
$frontendJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD
    npm run dev
}

# Wait for frontend to be ready
Wait-ForService "http://localhost:3000" "Frontend"

Write-Success "All services are running!"

# Display service status
Write-Host ""
Write-Host "================================================================"
Write-Success "🚀 All services running! Open http://localhost:3000 to view the demo."
Write-Host "================================================================"
Write-Host ""
Write-Host "Service Status:"
Write-Host "  📊 Frontend:        http://localhost:3000"
Write-Host "  🔄 Event Simulator: http://localhost:3001"
Write-Host "  📈 Stream Aggregator: http://localhost:3002"
Write-Host "  🎫 Workflow Stub:   http://localhost:3003"
Write-Host "  🤖 Reasoner:        http://localhost:5000"
Write-Host "  🧠 ML Service:      http://localhost:8000"
Write-Host ""
Write-Host "Press Ctrl+C to stop all services"
Write-Host ""

# Keep script running and show job status
try {
    while ($true) {
        Write-Host "Services running... (Press Ctrl+C to stop)" -ForegroundColor Green
        Start-Sleep -Seconds 10
        
        # Check if any jobs have failed
        $allJobs = @($eventSimulatorJob, $streamAggregatorJob, $workflowStubJob, $mlServiceJob, $reasonerJob, $frontendJob)
        $failedJobs = $allJobs | Where-Object { $_.State -eq "Failed" }
        
        if ($failedJobs) {
            Write-Warning "Some services have failed:"
            $failedJobs | ForEach-Object {
                Write-Host "  - $($_.Name): $($_.State)" -ForegroundColor Red
                Receive-Job $_ | ForEach-Object { Write-Host "    $_" -ForegroundColor Red }
            }
        }
    }
}
finally {
    Stop-AllServices
}
