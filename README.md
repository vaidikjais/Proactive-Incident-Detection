# Proactive Incident Detection & Advisory

A polished Next.js frontend for a hackathon demo showcasing AI-powered proactive incident detection and response capabilities. Built with Next.js, TailwindCSS, and shadcn/ui components.

## 🚀 Features

- **Real-time Anomaly Detection**: Interactive charts showing system metrics with simulated anomaly spikes
- **AI Reasoner Dashboard**: Live AI decision-making with confidence scores and recommendations
- **WhatsApp-style Notifications**: Mock WhatsApp interface for incident alerts
- **Automated Ticket Generation**: Dynamic ticket creation based on detected anomalies
- **Responsive Design**: Clean SaaS layout inspired by modern monitoring tools

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (Pages Router)
- **Styling**: TailwindCSS with custom color scheme
- **UI Components**: shadcn/ui (Card, Button, Badge, Table, Avatar)
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Development**: ESLint, Prettier, Jest

## 🎨 Design System

### Colors

- **Primary**: #0B3C5D (Deep Blue)
- **WhatsApp Header**: #075E54 (WhatsApp Green)
- **WhatsApp Bubble**: #DCF8C6 (Light Green)
- **Background Muted**: #F7FAFC (Light Gray)

### Fonts

- **Primary**: Inter
- **Secondary**: Poppins
- **Fallback**: System UI

## 📁 Project Structure

```
proactive-incident-detection/
├── components/
│   ├── ui/                    # shadcn/ui components
│   │   ├── button.js
│   │   ├── card.js
│   │   ├── badge.js
│   │   ├── table.js
│   │   └── avatar.js
│   ├── AnomalyChart.js        # Custom chart component
│   ├── ReasonerDecisionCard.js # AI decision display
│   └── NotificationPreview.js  # WhatsApp mock interface
├── pages/
│   ├── api/                   # API routes
│   │   ├── simulate.js        # Simulation control
│   │   ├── reasoner.js        # AI reasoner decisions
│   │   └── tickets.js         # Ticket generation
│   ├── index.js               # Landing page
│   ├── agent.js               # Agent dashboard
│   └── _app.js                # App wrapper
├── lib/
│   └── utils.js               # Utility functions
├── styles/
│   └── globals.css            # Global styles
├── package.json
├── tailwind.config.js
├── next.config.js
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+ (for Reasoner service)
- npm or yarn

### Quick Demo Setup

#### Option 1: One Command (Recommended)

```bash
npm run dev-all
```

#### Option 2: Manual Setup

1. **Install frontend dependencies**

   ```bash
   npm install
   ```

2. **Start all backend services** (in separate terminals):

   ```bash
   # Terminal 1 - Event Simulator
   cd backend/event-simulator && npm install && npm run dev

   # Terminal 2 - Stream Aggregator
   cd backend/stream-aggregator && npm install && npm run dev

   # Terminal 3 - Reasoner (Python)
   cd backend/reasoner && pip install -r requirements.txt && python -m src.main

   # Terminal 4 - Workflow Stub
   cd backend/workflow-stub && npm install && npm run dev

   # Terminal 5 - ML Service (Python)
   cd backend/ml-service && pip install -r requirements.txt && uvicorn src.api:app --host 0.0.0.0 --port 8000 --reload
   ```

3. **Start the frontend**

   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Startup Scripts

The project includes cross-platform startup scripts for easy demo setup:

- **`npm run dev-all`** - Starts all services with one command
- **`./dev.sh`** - Bash script for macOS/Linux
- **`.\dev.ps1`** - PowerShell script for Windows

See [STARTUP_GUIDE.md](./STARTUP_GUIDE.md) for detailed instructions.

### Available Scripts

- `npm run dev` - Start development server
- `npm run dev-all` - Start all services (frontend + backend)
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm test` - Run Jest tests

## 📱 Pages Overview

### Landing Page (`/`)

- Hero section with value proposition
- KPI metrics cards (static placeholders)
- Flow diagram explaining the process
- Call-to-action to agent dashboard

### Agent Dashboard (`/agent`)

- **Left Column**:
  - Real-time anomaly chart with simulated data
  - Simulation controls (Start/Stop)
- **Right Column**:
  - AI reasoner decision card with live updates
  - Generated tickets table
  - WhatsApp-style notification preview

## 🔌 API Endpoints

### `POST /api/simulate`

Controls the simulation state

```json
{
  "action": "start" | "stop"
}
```

### `GET /api/reasoner`

Returns AI reasoner decision with:

- Status (CRITICAL, WARNING, RESOLVED)
- Confidence score
- Analysis text
- Recommendations array
- Actions array
- Timestamp

### `GET /api/tickets`

Returns array of generated incident tickets with:

- ID, title, description
- Priority (HIGH, MEDIUM, LOW)
- Service name
- Status (OPEN, IN_PROGRESS, RESOLVED)
- Timestamp

## 🎯 Key Components

### AnomalyChart

- Real-time SVG-based chart
- Simulates anomaly spikes during simulation
- Visual indicators for normal vs. anomalous states
- Responsive design with grid lines and data points

### ReasonerDecisionCard

- Displays AI reasoning in real-time
- Status badges with appropriate colors
- Structured recommendations and actions
- Polls API every 3 seconds during simulation

### NotificationPreview

- WhatsApp-style chat interface
- Mock conversation between AI bot and user
- Real-time notification updates
- Responsive design with proper chat bubbles

## 🎨 Customization

### Adding New Metrics

1. Update the `kpiMetrics` array in `pages/index.js`
2. Add corresponding icons from Lucide React
3. Customize colors and descriptions

### Modifying Simulation Behavior

1. Edit `pages/api/simulate.js` for simulation control
2. Update `pages/api/reasoner.js` for AI decision patterns
3. Modify `pages/api/tickets.js` for ticket generation logic

### Styling Changes

1. Update `tailwind.config.js` for color scheme changes
2. Modify `styles/globals.css` for global styles
3. Use Tailwind classes for component-specific styling

## 🚀 Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Connect repository to Vercel
3. Deploy automatically

### Other Platforms

1. Build the project: `npm run build`
2. Start production server: `npm run start`
3. Configure environment variables if needed

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run linting and formatting
5. Submit a pull request

## 📄 License

This project is created for hackathon demonstration purposes.

## 🎯 Demo Flow

1. **Start at Landing Page**: Overview of the system and capabilities
2. **Navigate to Agent Dashboard**: Click "Go to Live Demo"
3. **Start Simulation**: Click "Start Simulation" in the Simulation Controls
4. **Observe Real-time Updates**:
   - **Anomaly Chart**: Shows transaction latency spikes in real-time
   - **AI Decisions**: Displays rule-based and LLM-powered decisions
   - **Ticket Table**: Auto-generated incident tickets with priorities
   - **WhatsApp Mock**: Proactive advisory messages with action buttons
5. **Stop Simulation**: Click "Stop Simulation" to end the demo

## 🧪 Testing

### Run Frontend Tests

```bash
npm test
```

### Run Backend Tests

```bash
# Event Simulator
cd backend/event-simulator && npm test

# Stream Aggregator
cd backend/stream-aggregator && npm test

# Reasoner
cd backend/reasoner && python -m pytest
```

### Demo Validation

```bash
./scripts/demo-check.sh
```

## 🔧 Environment Variables

### Quick Setup

Run the setup script to create your environment configuration:

```bash
./setup-env.sh
```

This will:

- Create a `.env` file from the template
- Prompt for your OpenAI API key (optional)
- Configure all services with default settings

### Manual Setup

1. **Copy the environment template:**

   ```bash
   cp env.template .env
   ```

2. **Edit `.env` and add your OpenAI API key:**

   ```bash
   OPENAI_API_KEY=your_actual_openai_api_key_here
   ```

3. **Key Environment Variables:**

   **Frontend Configuration:**

   ```bash
   NEXT_PUBLIC_WS_URL=ws://localhost:3001/ws
   NEXT_PUBLIC_WORKFLOW_BASE=http://localhost:3003
   NEXT_PUBLIC_REASONER_BASE=http://localhost:5000
   NEXT_PUBLIC_STREAM_AGGREGATOR_BASE=http://localhost:3002
   ```

   **OpenAI/GenAI Configuration:**

   ```bash
   OPENAI_API_KEY=your_openai_api_key_here
   MOCK_MODE=false  # Set to true for safe demo mode
   OPENAI_MODEL=gpt-3.5-turbo
   GENAI_MAX_TOKENS=150
   ```

   **Service Ports:**

   ```bash
   EVENT_SIMULATOR_PORT=3001
   STREAM_AGGREGATOR_PORT=3002
   WORKFLOW_STUB_PORT=3003
   REASONER_PORT=5000
   ML_SERVICE_PORT=8000
   ```

### GenAI Features

- **With OpenAI API Key**: Full GenAI reasoning with real LLM responses
- **Without API Key**: Safe MOCK_MODE with simulated responses
- **Cost Control**: Built-in token limits and caching to prevent excessive usage

## 🎨 Design System

- **Background**: #0A0A0A (main)
- **Card surface**: #111111 / #1A1A1A
- **Primary accent**: #2563EB (blue)
- **Success accent**: #22C55E (green)
- **Alert accent**: #FACC15 (yellow, sparingly used)
- **Text**: #FFFFFF (primary), #A0A0A0 (secondary)

The demo showcases a complete proactive incident detection workflow with AI-powered analysis and automated response capabilities.
