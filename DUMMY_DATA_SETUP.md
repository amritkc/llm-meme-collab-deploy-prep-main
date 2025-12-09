# Dummy Data Configuration - LLMeme App

## Overview
The application has been configured to run completely in **dummy/offline mode** without requiring backend API calls. All API endpoints now return mock data for testing and development.

## Files Modified

### 1. **src/constants.js**
- Updated `API_BASE_URL` to `http://localhost:8000/api`
- Added `USE_DUMMY_DATA = true` flag for future reference

### 2. **src/App.js**
- Updated `saveTask` function to handle dummy responses with fallback error handling
- Returns mock response object instead of making real API calls
- Includes timestamp and success status in dummy responses

### 3. **src/components/ConsentForm.js**
- Removed actual API call to `/consent` endpoint
- Now generates dummy participant ID locally
- Automatically navigates to `/memes` after consent form submission

### 4. **src/Home.js**
- **fetchChatHistory**: Returns empty dummy chat history
- **fetchIdeas**: Returns empty dummy ideas array
- **fetchTask**: Returns complete dummy task object with:
  - Sample meme template (baby.jpg)
  - Task topic: "Work"
  - Pre-filled description and instructions
  - Timer initialized with 5-minute duration
- **promptLLM**: 
  - Returns dummy LLM responses
  - Generates 3 sample meme ideas locally
  - Adds ideas to state without API calls

### 5. **src/components/UserInfoForm.js**
- Removed API call to save user info
- Dummy response returns success message
- Redirects to `/memes` page

### 6. **src/components/ImageEditorPage.js**
- **fetchBestIdeas**: Returns 2 dummy favorite ideas
- **handleSaveToDatabase**: Logs image data and navigates without API calls

### 7. **src/components/SortedIdeaListComponent.js**
- **handleCheckboxChange**: Updates ideas locally without API calls

### 8. **src/components/EditableIdeaListComponent.js**
- **handleLike**: Toggles like status locally
- **handleDelete**: Removes ideas from local state
- **saveIdea**: 
  - Generates unique ID for new ideas
  - Returns updated idea without API calls

## Dummy Data Samples

### Sample Task
```javascript
{
  index: 0,
  topic: 'Work',
  image: {
    id: 0,
    openAIId: 'file-c1xfJ3bjdbjh2aZEYNOy3Xlo',
    url: '/meme-templates/baby.jpg',
    alt: 'Baby meme template'
  },
  completed: false,
  isBaseline: true,
  description: [
    { text: 'Please come up with as many funny or interesting captions...' },
    { text: 'The captions should be about the topic of work.', highlight: true },
    { text: 'Use the list on the right to record all your ideas.' },
    { text: 'Please use 4-5 minutes to come up with as many ideas as possible.' }
  ],
  timers: {
    generateIdeas: [current_time + 5_minutes],
    pickFavorites: null,
    generateImages: null
  }
}
```

### Sample Meme Ideas
```javascript
[
  { text: "When the LLM understands your meme idea perfectly" },
  { text: "Me waiting for the API to respond" },
  { text: "POV: You finally get the perfect meme caption" }
]
```

## How to Run

### Frontend
```bash
npm start
```
React app will run on `http://localhost:3000`

### Backend (Optional - Not Required)
```bash
npm run start:backend
```
Backend will run on `http://localhost:8000`

## Features Working with Dummy Data

✅ Consent form submission  
✅ Task display and navigation  
✅ Chat interface with dummy responses  
✅ Idea generation and management  
✅ Idea editing (add, delete, like)  
✅ Image editor page  
✅ Task completion flow  
✅ Navigation between pages  

## Switching Back to Real API

To use real API calls instead of dummy data:

1. Remove the dummy response code from each component
2. Restore the original `fetch()` calls
3. Ensure backend server is running
4. Update `API_BASE_URL` if needed

## Notes

- All dummy data is generated locally on the client side
- No network requests are made to the backend
- UI/UX flows work identically to real implementation
- Perfect for testing UI components and user interactions
- Timer functionality works with dummy data
