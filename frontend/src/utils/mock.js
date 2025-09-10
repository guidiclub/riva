// Mock data for the application
export const mockData = {
  currentUser: null, // Will be set when user joins a room
  
  participants: [
    {
      id: 1,
      name: 'John Developer',
      email: 'john@livatalk.org',
      isVideoOn: true,
      isMuted: false,
      joinedAt: new Date(Date.now() - 300000), // 5 minutes ago
    },
    {
      id: 2,
      name: 'Sarah Designer',
      email: 'sarah@livatalk.org',
      isVideoOn: false,
      isMuted: true,
      joinedAt: new Date(Date.now() - 600000), // 10 minutes ago
    },
    {
      id: 3,
      name: 'Mike Manager',
      email: 'mike@livatalk.org',
      isVideoOn: true,
      isMuted: false,
      joinedAt: new Date(Date.now() - 900000), // 15 minutes ago
    }
  ],

  chatMessages: [
    {
      id: 1,
      user: 'System',
      message: 'Welcome to LivaTalk workspace! AI translation is available.',
      timestamp: new Date(Date.now() - 1800000), // 30 minutes ago
      isSystem: true
    },
    {
      id: 2,
      user: 'John Developer',
      message: 'Hey everyone! Ready to start the project discussion?',
      timestamp: new Date(Date.now() - 1200000), // 20 minutes ago
    },
    {
      id: 3,
      user: 'Sarah Designer',
      message: 'Yes! I have the mockups ready to share.',
      timestamp: new Date(Date.now() - 1000000), // ~17 minutes ago
    },
    {
      id: 4,
      user: 'Mike Manager',
      message: 'Perfect. Let me share the NDA first for everyone to sign.',
      timestamp: new Date(Date.now() - 800000), // ~13 minutes ago
      files: [
        {
          name: 'LivaTalk_NDA_2025.pdf',
          size: 245760, // ~240KB
          type: 'application/pdf'
        }
      ]
    },
    {
      id: 5,
      user: 'System',
      message: 'NDA document shared. Please review and sign digitally.',
      timestamp: new Date(Date.now() - 780000), // ~13 minutes ago
      isSystem: true
    }
  ],

  // Mock room settings
  roomSettings: {
    aiTranslationEnabled: false,
    recordingEnabled: false,
    chatEnabled: true,
    fileShareEnabled: true,
    maxParticipants: 50
  },

  // Mock AI features
  aiFeatures: {
    translationLanguages: [
      'English', 'Spanish', 'French', 'German', 'Italian', 
      'Portuguese', 'Russian', 'Chinese', 'Japanese', 'Korean',
      'Arabic', 'Hindi', 'Dutch', 'Swedish', 'Norwegian'
    ],
    codeAssistantEnabled: true,
    speechToTextEnabled: true,
    smartSummariesEnabled: true
  },

  // Mock file types for upload
  supportedFileTypes: {
    documents: ['.pdf', '.doc', '.docx', '.txt', '.rtf'],
    images: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg'],
    videos: ['.mp4', '.avi', '.mov', '.wmv', '.flv'],
    audio: ['.mp3', '.wav', '.flac', '.aac'],
    archives: ['.zip', '.rar', '.7z', '.tar'],
    code: ['.js', '.py', '.java', '.cpp', '.html', '.css']
  },

  // Mock error messages
  errorMessages: {
    aiDrivers: {
      title: 'AI Translation Drivers Required',
      message: 'To enable AI translation features, you need to install the latest AI processing drivers for optimal performance.',
      primaryAction: 'Download Drivers',
      secondaryAction: 'Learn More'
    },
    microphoneDrivers: {
      title: 'Microphone Driver Issue', 
      message: 'Your microphone doesn\'t work. Try to update your drivers for better audio performance.',
      primaryAction: 'Download Now',
      secondaryAction: 'Dismiss'
    },
    cameraAccess: {
      title: 'Camera Access Required',
      message: 'Please allow camera access to enable video features.',
      primaryAction: 'Allow Camera',
      secondaryAction: 'Skip'
    }
  }
};

// Helper functions for mock data manipulation
export const mockHelpers = {
  addMessage: (message) => {
    const newMessage = {
      id: Date.now(),
      timestamp: new Date(),
      ...message
    };
    mockData.chatMessages.push(newMessage);
    return newMessage;
  },

  addParticipant: (participant) => {
    const newParticipant = {
      id: Date.now(),
      joinedAt: new Date(),
      isVideoOn: false,
      isMuted: true,
      ...participant
    };
    mockData.participants.push(newParticipant);
    return newParticipant;
  },

  removeParticipant: (participantId) => {
    mockData.participants = mockData.participants.filter(p => p.id !== participantId);
  },

  updateParticipant: (participantId, updates) => {
    const index = mockData.participants.findIndex(p => p.id === participantId);
    if (index !== -1) {
      mockData.participants[index] = { ...mockData.participants[index], ...updates };
    }
  },

  clearChat: () => {
    mockData.chatMessages = [];
  },

  simulateTyping: (username, callback) => {
    const typingMessage = {
      id: 'typing',
      user: username,
      message: 'is typing...',
      timestamp: new Date(),
      isTyping: true
    };
    mockData.chatMessages.push(typingMessage);
    
    setTimeout(() => {
      mockData.chatMessages = mockData.chatMessages.filter(m => m.id !== 'typing');
      if (callback) callback();
    }, 2000);
  }
};