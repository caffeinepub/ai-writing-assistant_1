# AI Writing Assistant

## Current State
New project with empty Motoko backend and no frontend implementation.

## Requested Changes (Diff)

### Add
- Full AI writing assistant UI similar to OpenAI ChatGPT interface
- Sidebar with New Chat button, chat history list, upgrade/settings/user row
- Main chat panel with mode toolbar (Improve, Summarize, Translate, Fix Grammar, Tone Adjust)
- Message list with user and assistant message bubbles
- Composer input with send button, attachment and microphone icon buttons
- Dark navy sidebar + light chat workspace layout
- Backend: store conversations and messages (title, messages array, timestamps)
- Backend: CRUD for conversations (create, list, get, delete)
- Backend: add message to a conversation
- Simulated AI responses (streamed/delayed response from backend using canned writing suggestions)

### Modify
- Nothing (new project)

### Remove
- Nothing

## Implementation Plan
1. Generate Motoko backend with conversation/message storage and CRUD APIs
2. Build React frontend with sidebar, chat panel, mode toolbar, message bubbles, and composer
3. Wire frontend to backend for persistent conversations
4. Add simulated AI assistant responses based on selected writing mode
