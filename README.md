# AI Concierge Web Application

A production-ready AI concierge web application built with Next.js 14, TypeScript, Tailwind CSS, and Framer Motion. This intelligent assistant helps guide users through your services, collect lead information, and provide personalized recommendations.

## Features

- 🤖 **Intelligent Conversation Flow**: Multi-step conversation that guides users through identifying their organization type, interests, and needs
- 🎤 **Voice Input**: Speech-to-text using Web Speech API with AssemblyAI fallback for accurate transcription
- 💬 **Chat Interface**: Clean, premium chat UI with smooth animations
- 🌓 **Dark & Light Mode**: Theme switching with next-themes
- 📊 **Admin Dashboard**: View and manage collected leads
- 🎨 **Premium Design**: Calm, thoughtful, intelligent UI with Framer Motion animations
- 🔄 **1-1 Voice Call Mode**: Full voice conversation with AI speaking and continuous listening
- 📚 **Dynamic Knowledge Base**: Live website scraping, CSV data integration, and comprehensive knowledge base

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **UI Components**: shadcn/ui inspired components
- **Theme**: next-themes for dark/light mode
- **Speech Recognition**: Web Speech API (primary), AssemblyAI API (fallback)
- **Text-to-Speech**: Browser's native speechSynthesis API
- **Data Storage**: Local JSON file (can be migrated to database)

## Getting Started

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_ASSEMBLYAI_API_KEY=your_assemblyai_api_key_here
```

**Note**: AssemblyAI is optional and used as a fallback for voice input. The app works with Web Speech API by default.

Get your API key from: https://www.assemblyai.com/dashboard/activation

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build

```bash
npm run build
npm start
```

## Pages

- **/** - Marketing landing page with embedded chat widget
- **/demo** - Full-screen assistant experience
- **/admin/leads** - Dashboard to view collected leads
- **/voice-test** - Voice input testing page

## Conversation Flow

1. **Greeting**: Asks about organization type (Company / NGO / School / Individual)
2. **Offering**: Asks what they're exploring (Workshop / Tool / Strategy)
3. **Clarifying Questions**: 2-3 context-specific questions
4. **Summary**: Presents understanding and asks for confirmation
5. **Lead Collection**: Collects name, email, phone, company to connect

## Voice Features

### Voice Input (Text Input)
- Click the microphone button in the chat input
- Speak your message
- Web Speech API converts speech to text in real-time
- Edit the transcribed text before sending

### 1-1 Voice Call Mode
- Click "Start Voice Call" button
- AI greets you and starts listening
- Speak naturally - AI will respond with voice
- Continuous conversation with automatic listening
- Call controls: Mute, Interrupt, End Call
- Real-time transcript display

## Knowledge Base

The chatbot has a comprehensive knowledge base that:

1. **Live Website Scraping**: Fetches content from your website in real-time
2. **CSV Data Integration**: Uses scraped data from CSV files
3. **Hardcoded Knowledge**: Comprehensive fallback knowledge base

The system prioritizes: Live Website → CSV Data → Hardcoded Knowledge

## Data Storage

Leads are stored in `data/leads.json`. The data directory is automatically created on first use.

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── leads/              # API routes for lead management
│   │   ├── transcribe-stream/  # AssemblyAI transcription endpoint
│   │   ├── csv-knowledge/      # CSV data API endpoint
│   │   └── fetch-website/      # Live website scraping endpoint
│   ├── admin/leads/            # Admin dashboard page
│   ├── demo/                   # Full-screen demo page
│   ├── voice-test/             # Voice testing page
│   ├── layout.tsx              # Root layout with theme provider
│   ├── page.tsx                # Home page
│   └── globals.css             # Global styles
├── components/
│   ├── ui/                     # Reusable UI components
│   ├── chat-widget.tsx         # Main chat component
│   ├── voice-waveform.tsx      # Voice recording animation
│   ├── header.tsx              # Site header
│   └── footer.tsx              # Site footer
├── lib/
│   ├── leads.ts                # Lead storage utilities
│   ├── assemblyai.ts           # AssemblyAI configuration
│   ├── csv-knowledge.ts        # CSV knowledge utilities
│   └── utils.ts                # Utility functions
├── data/                       # Data storage directory
└── csvs/                       # CSV knowledge base files
```

## Features in Detail

### Chat Widget

- Floating widget mode (on home page)
- Full-screen mode (on /demo page)
- Smooth animations with Framer Motion
- Voice input with Web Speech API
- Message history with scroll
- Responsive design
- Mobile hamburger menu

### Voice Input

- **Web Speech API**: Primary method for speech-to-text
  - Continuous listening mode
  - Real-time transcript display
  - Auto-restart on errors
  - Audio level monitoring

- **AssemblyAI Fallback**: High-quality transcription when Web Speech API fails
  - Uses MediaRecorder API to capture audio
  - Better accuracy for complex speech
  - Works across all modern browsers

### Voice Call Mode

- Full 1-1 voice conversation
- AI speaks responses using text-to-speech
- Continuous listening for user input
- Real-time transcript display
- Call controls (mute, interrupt, end call)
- Call timer and status indicators
- Responsive with minimal delays

### Lead Collection

Structured lead data includes:
- Organization type
- Offering interest
- Clarifying answers
- Summary
- Contact information (name, email, phone, company)
- Status tracking
- Timestamp

## Customization

### Updating Conversation Flow

Edit `components/chat-widget.tsx` to modify:
- Conversation logic
- Clarifying questions
- Knowledge base responses
- Voice call behavior

### Styling

Styles are in Tailwind CSS. Theme colors can be customized in:
- `app/globals.css` - Global theme colors
- `tailwind.config.ts` - Tailwind configuration

### Knowledge Base

Update the knowledge base in `components/chat-widget.tsx`:
- Modify `FUTURELAB_KNOWLEDGE` object for hardcoded knowledge
- Add CSV files to `csvs/` folder for dynamic content
- Update `searchKnowledge` function for custom query handling

### Lead Storage

To migrate from JSON to a database:
1. Update `lib/leads.ts` with your database queries
2. Modify `app/api/leads/route.ts` to use your database

### API Configuration

- **AssemblyAI**: Configure API key in `.env.local` (optional)
- **Website Scraping**: Update URL in `app/api/fetch-website/route.ts`
- **CSV Knowledge**: Add CSV files to `csvs/` folder

## Deployment

See `DEPLOYMENT.md` for detailed deployment instructions.

Quick deploy to Vercel:
1. Push code to GitHub
2. Import project on [vercel.com](https://vercel.com)
3. Add environment variables
4. Deploy!

## Browser Support

- Chrome/Edge: Full support (Web Speech API + AssemblyAI)
- Firefox: Full support (Web Speech API + AssemblyAI)
- Safari: Limited Web Speech API support (AssemblyAI recommended)
- Mobile: Full support on modern browsers

## Troubleshooting

### Voice not working?
- Check microphone permissions in browser settings
- Try AssemblyAI fallback if Web Speech API fails
- Check browser console for errors
- Test on `/voice-test` page

### Build fails?
- Run `npm install` to ensure all dependencies are installed
- Check for TypeScript errors: `npm run lint`
- Verify all environment variables are set

### API routes not working?
- Check server logs in terminal
- Verify API routes are in `app/api/` folder
- Ensure environment variables are set correctly

## License

MIT
