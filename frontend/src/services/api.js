import axios from 'axios';

const BACKEND_URL = import.meta.env?.REACT_APP_BACKEND_URL || process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
const API = `${BACKEND_URL}/api`;

console.log('Backend URL:', BACKEND_URL); // Debug log

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Room Management API
export const roomAPI = {
  
  async createRoom(roomId, userEmail, nickname) {
    if (!nickname || !nickname.trim()) {
      throw new Error('Nickname is required to create a room');
    }
    const cleanNickname = nickname.trim();
    try {
      const response = await apiClient.post('/rooms/create', {
        roomId,
        userEmail,
        userName: cleanNickname,
        nickname: cleanNickname
      });
      return response.data;
    } catch (error) {
      if (error.response?.status === 403) {
        throw new Error('Access denied: Insufficient permissions');
      }
      throw error;
    }
  },

  async joinRoom(roomId, userEmail, nickname) {
    if (!nickname || !nickname.trim()) {
      throw new Error('Nickname is required to join a room');
    }
    const cleanNickname = nickname.trim();
    const response = await apiClient.post('/rooms/join', {
      roomId,
      userEmail,
      userName: cleanNickname,
      nickname: cleanNickname
    });
    return response.data;
  },

  getParticipants: async (roomId) => {
    const res = await fetch(`/api/rooms/${roomId}/participants`);
    const data = await res.json();
    return {
      success: res.ok,
      participants: data.participants.map((p) => ({
        ...p,
        nickname: p.nickname || p.name,
        bio: p.bio || '',
        avatar_url: p.avatar_url || null,
        twitter_link: p.twitter_link || null,
        linkedin_link: p.linkedin_link || null,
      })),
    };
  },

  async leaveRoom(roomId, userEmail) {
    const response = await apiClient.post(`/rooms/${roomId}/leave`, {
      userEmail
    });
    return response.data;
  },

  async updateParticipantStatus(roomId, userEmail, isVideoOn, isAudioOn) {
    const response = await apiClient.post(`/rooms/${roomId}/participant-status`, {
      userEmail,
      isVideoOn,
      isAudioOn
    });
    return response.data;
  }
};

// Message/Chat API
export const messageAPI = {
  async getMessages(roomId, limit = 50, offset = 0) {
    const response = await apiClient.get(`/messages/${roomId}`, {
      params: { limit, offset }
    });
    return response.data;
  },

  async sendMessage(roomId, userEmail, userName, message, messageType = 'text') {
    const response = await apiClient.post('/messages/send', {
      roomId,
      userEmail,
      userName,
      message,
      messageType
    });
    return response.data;
  }
};

// File Management API
export const fileAPI = {
  async uploadFile(file, roomId, userEmail) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('roomId', roomId);
    formData.append('userEmail', userEmail);

    const response = await apiClient.post('/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  getDownloadUrl(fileId) {
    return `${API}/files/download/${fileId}`;
  }
};

// User Management API
export const userAPI = {
  async updatePreferences(email, preferences) {
    const response = await apiClient.post('/users/preferences', {
      email,
      preferences
    });
    return response.data;
  },

  async getPreferences(email) {
    const response = await apiClient.get(`/users/preferences/${email}`);
    return response.data;
  },

  async getProfile(user_id) {
    try {
      const response = await apiClient.get(`/users/${user_id}/profile`);
      return response.data;
    } catch (error) {
      console.error('Failed to get profile:', error);
      if (error.response?.status === 404) {
        throw new Error('Profile not found');
      }
      throw error;
    }
  }
};

// Error Management API - Enhanced for custom error messages and buttons
export const errorAPI = {
  // Get error configurations for a room
  async getErrorConfigs(roomId) {
    const response = await apiClient.get(`/errors/configs/${roomId}`);
    return response.data;
  },

  // Update/create error configuration with custom message and buttons
  async updateErrorConfig(roomId, errorType, customMessage, buttons = []) {
    const response = await apiClient.post('/errors/config', {
      roomId,
      errorType,
      customMessage,
      buttons // Array of { text: string, action: string, url?: string }
    });
    return response.data;
  },

  // Trigger an error in a room with optional participants
  async triggerError(roomId, errorType, participants = [], customMessage = null, buttons = []) {
    const response = await apiClient.post('/errors/trigger', {
      roomId,
      errorType,
      participants,
      customMessage,
      buttons
    });
    return response.data;
  },

  // Get active errors for a room
  async getActiveErrors(roomId) {
    const response = await apiClient.get(`/errors/active/${roomId}`);
    return response.data;
  },

  // Resolve an error
  async resolveError(triggerId) {
    const response = await apiClient.post(`/errors/resolve/${triggerId}`);
    return response.data;
  },

  // NEW: Bot-driven error configuration
  async configureBotError(roomId, errorType, customMessage, buttons) {
    const response = await apiClient.post('/errors/bot-config', {
      roomId,
      errorType,
      customMessage,
      buttons
    });
    return response.data;
  }
};

// Health check API
export const healthAPI = {
  async checkHealth() {
    const response = await apiClient.get('/health');
    return response.data;
  }
};

// Enhanced error interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    if (error.response) {
      const errorMessage = error.response.data?.detail || error.response.data?.message || 'Server error';
      if (error.response.status === 403) {
        throw new Error('Access denied: Insufficient permissions');
      }
      if (errorMessage.includes('Nickname')) {
        throw new Error(errorMessage);
      }
      throw new Error(errorMessage);
    } else if (error.request) {
      throw new Error('No response from server. Please check your connection.');
    } else {
      throw new Error('Request failed: ' + error.message);
    }
  }
);

export default apiClient;