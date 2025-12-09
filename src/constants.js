export const API_BASE_URL = 'http://localhost:8000/api';
export const API_URL_OPENAI = (participantId, taskId) => `${API_BASE_URL}/users/${participantId}/tasks/${taskId}/chats/messages`;
export const API_URL_JSON_ASSISTANT = (participantId, taskId) => `${API_BASE_URL}/users/${participantId}/tasks/${taskId}/chats/json`;

// Enable dummy data mode for development
export const USE_DUMMY_DATA = true;

export const ACTIONS = {
  START_TIMER: 'start_timer',
  STOP_TIMER: 'stop_timer',
};

export const STORAGE_KEYS = Object.freeze({
  PARTICIPANT_ID: 'participantId',
  TIMER_END: 'timerEndTime',
});

export const TIMER_DURATIONS = {
  GENERATE_IDEAS: 20 * 1000,                // 20 seconds
  GENERATE_IDEAS_MIN: 20 * 1000,            // 20 seconds
  PICK_FAVORITES: 20 * 1000,                // 20 seconds
  GENERATE_IMAGES: 20 * 1000,               // 20 seconds
};

export const QUALTRICS_URL = (participantId) => `https://migroup.qualtrics.com/jfe/form/SV_0BTV7dkGkxZw8HI?participant-id=${participantId}`;