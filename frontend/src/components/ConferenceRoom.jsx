import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  MessageSquare, 
  Users, 
  Twitter, 
  Linkedin,
  AlertTriangle 
} from 'lucide-react';
import { toast } from 'sonner';
import { roomAPI, errorAPI } from '../services/api';

// Mock WebRTC setup (replace with your actual WebRTC implementation)
const WebRTCService = {
  startVideo: async () => console.log('Starting video...'),
  stopVideo: async () => console.log('Stopping video...'),
  startAudio: async () => console.log('Starting audio...'),
  stopAudio: async () => console.log('Stopping audio...')
};

const ConferenceRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeErrors, setActiveErrors] = useState([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const videoRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Load room data, participants, and active errors
  useEffect(() => {
    const loadRoomData = async () => {
      try {
        const userData = JSON.parse(sessionStorage.getItem('currentUser'));
        if (!userData || userData.roomId !== roomId) {
          toast.error('Invalid session. Please join the room again.');
          navigate('/');
          return;
        }
        setCurrentUser(userData);

        // Fetch participants
        const participantsResponse = await roomAPI.getParticipants(roomId);
        if (participantsResponse.success) {
          setParticipants(participantsResponse.participants);
        } else {
          toast.error('Failed to load participants');
        }

        // Fetch active errors
        const errorsResponse = await errorAPI.getActiveErrors(roomId);
        if (errorsResponse.success) {
          setActiveErrors(errorsResponse.errors);
        } else {
          toast.error('Failed to load active errors');
        }
      } catch (error) {
        console.error('Error loading room:', error);
        toast.error('Error loading room data');
        navigate('/');
      }
    };

    loadRoomData();

    // Mock WebRTC initialization
    WebRTCService.startVideo();
    WebRTCService.startAudio();

    // Cleanup on unmount
    return () => {
      WebRTCService.stopVideo();
      WebRTCService.stopAudio();
    };
  }, [roomId, navigate]);

  // Scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle new errors in real-time (e.g., via WebSocket or polling)
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const errorsResponse = await errorAPI.getActiveErrors(roomId);
        if (errorsResponse.success) {
          setActiveErrors(errorsResponse.errors);
        }
      } catch (error) {
        console.error('Error fetching active errors:', error);
      }
    }, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, [roomId]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      const message = {
        id: Date.now(),
        sender: currentUser?.name || 'You',
        content: newMessage,
        timestamp: new Date().toISOString()
      };
      setMessages([...messages, message]);
      setNewMessage('');
      // TODO: Send to backend via API
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
    }
  };

  const toggleVideo = async () => {
    try {
      if (isVideoOn) {
        await WebRTCService.stopVideo();
        setIsVideoOn(false);
        toast.info('Video turned off');
      } else {
        await WebRTCService.startVideo();
        setIsVideoOn(true);
        toast.info('Video turned on');
      }
    } catch (error) {
      console.error('Error toggling video:', error);
      toast.error('Failed to toggle video');
    }
  };

  const toggleAudio = async () => {
    try {
      if (isAudioOn) {
        await WebRTCService.stopAudio();
        setIsAudioOn(false);
        toast.info('Audio turned off');
      } else {
        await WebRTCService.startAudio();
        setIsAudioOn(true);
        toast.info('Audio turned on');
      }
    } catch (error) {
      console.error('Error toggling audio:', error);
      toast.error('Failed to toggle audio');
    }
  };

  // Handle error button actions
  const handleErrorAction = async (errorId, action, url) => {
    try {
      if (action === 'resolve') {
        await errorAPI.resolveError(errorId);
        setActiveErrors(activeErrors.filter((err) => err.id !== errorId));
        toast.success('Error resolved');
      } else if (action === 'url' && url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (error) {
      console.error('Error handling action:', error);
      toast.error('Failed to handle error action');
    }
  };

  // UserProfileModal component
  const UserProfileModal = ({ isOpen, onClose, user }) => {
    if (!user) return null;
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
<DialogTitle>{user.nickname || user.name || 'Unknown User'}</DialogTitle>
            <DialogDescription>Profile details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
{user.avatar_url && (
  <img
    src={user.avatar_url}
    alt={`${user.nickname || user.name}'s avatar`}
    className="w-20 h-20 rounded-full mx-auto object-cover"
  />
)}

{user.bio ? (
  <p className="text-sm text-gray-600 dark:text-gray-300">{user.bio}</p>
) : (
  <p className="text-sm text-gray-500 italic">No bio provided</p>
)}

            <div className="flex flex-col space-y-2">
              {user.twitter_link && (
                <a 
                  href={user.twitter_link} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center p-2 border rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <Twitter className="w-4 h-4 mr-2 text-blue-500" />
                  Twitter
                </a>
              )}
              {user.linkedin_link && (
                <a 
                  href={user.linkedin_link} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center p-2 border rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <Linkedin className="w-4 h-4 mr-2 text-blue-700" />
                  LinkedIn
                </a>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 transition-colors duration-300">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Video Section */}
          <div className="flex-1">
            <Card className="bg-white dark:bg-gray-800 border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Conference Room: #{roomId}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-4 left-4 flex space-x-2">
                    <Button
                      variant={isVideoOn ? 'default' : 'destructive'}
                      size="icon"
                      onClick={toggleVideo}
                      className="rounded-full"
                    >
                      {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                    </Button>
                    <Button
                      variant={isAudioOn ? 'default' : 'destructive'}
                      size="icon"
                      onClick={toggleAudio}
                      className="rounded-full"
                    >
                      {isAudioOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                    </Button>
                  </div>
                </div>
                {/* Error Display */}
                {activeErrors.map((error) => (
                  <Card key={error.id} className="mt-4 bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700">
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                        <p className="text-sm text-red-800 dark:text-red-200">
                          {error.customMessage || 'An error occurred'}
                        </p>
                      </div>
                      <div className="flex space-x-2 mt-2">
                        {error.buttons?.map((button, index) => (
                          <Button
                            key={index}
                            variant={index === 0 ? 'default' : 'outline'}
                            onClick={() => handleErrorAction(error.id, button.action, button.url)}
                          >
                            {button.text}
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Chat and Participants Section */}
          <div className="w-full md:w-80 flex flex-col gap-6">
            {/* Participants */}
            <Card className="bg-white dark:bg-gray-800 border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Participants ({participants.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {participants.map((participant) => (
                  <Card 
                    key={participant.email} 
                    className={`bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 relative transition-all duration-300 shadow-sm hover:shadow-md ${participant.is_admin ? 'cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20' : ''}`}
                    onClick={() => {
                      if (participant.is_admin) {
                        setSelectedUser(participant);
                        setShowProfileModal(true);
                      }
                    }}
                  >
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
<div className="flex items-center gap-3">
  {participant.avatar_url && (
    <img
      src={participant.avatar_url}
      alt="avatar"
      className="w-8 h-8 rounded-full object-cover"
    />
  )}
  <div>
    <p className="font-medium text-gray-800 dark:text-white">
      {participant.nickname || participant.name || 'Unknown'}
    </p>
    <p className="text-sm text-gray-500 dark:text-gray-400">
      {participant.email}
    </p>
  </div>
</div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {participant.email}
                        </p>
                      </div>
                      {participant.is_admin && (
                        <Badge 
                          variant="secondary" 
                          className="text-xs absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          View Profile
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>

            {/* Chat */}
            <Card className="bg-white dark:bg-gray-800 border-0 shadow-lg flex-1">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MessageSquare className="w-5 h-5 mr-2" />
                  Chat
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col h-[300px]">
                <div className="flex-1 overflow-y-auto space-y-4 p-4">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender === currentUser?.name ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] p-3 rounded-lg ${
                          msg.sender === currentUser?.name
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-200 dark:bg-gray-700 dark:text-white'
                        }`}
                      >
                        <p className="text-sm font-medium">{msg.sender}</p>
                        <p>{msg.content}</p>
                        <p className="text-xs opacity-70">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                <div className="flex gap-2 p-4 border-t dark:border-gray-700">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="dark:bg-gray-700 dark:text-white"
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <Button onClick={handleSendMessage}>Send</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <UserProfileModal 
        isOpen={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
        user={selectedUser} 
      />
    </div>
  );
};

export default ConferenceRoom;