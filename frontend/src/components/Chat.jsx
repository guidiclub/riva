import React, { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { 
  Send, 
  Upload, 
  FileText, 
  Image, 
  Video,
  Download,
  X,
  Paperclip,
  FileCheck,
  Shield,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { messageAPI, fileAPI } from '../services/api';

const Chat = ({ roomId, currentUser, messages, setMessages }) => {
  const [newMessage, setNewMessage] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() && selectedFiles.length === 0) return;
    if (!currentUser) return;

    try {
      // Upload files first if any
      if (selectedFiles.length > 0) {
        setIsUploading(true);
        
        for (const file of selectedFiles) {
          await fileAPI.uploadFile(file, roomId, currentUser.email);
          
          // Show special message for NDA files
          if (file.name.toLowerCase().includes('nda')) {
            setTimeout(() => {
              toast.success('🔒 NDA document uploaded successfully!', {
                description: 'Document is now available for digital signature.',
                duration: 5000
              });
            }, 1000);
          }
        }
        
        setSelectedFiles([]);
        setIsUploading(false);
        
        // Refresh messages to show file upload messages
        const response = await messageAPI.getMessages(roomId);
        if (response.success) {
          setMessages(response.messages);
        }
      }

      // Send text message if any
      if (newMessage.trim()) {
        const response = await messageAPI.sendMessage(
          roomId,
          currentUser.email,
          currentUser.name,
          newMessage
        );

        if (response.success) {
          setMessages(prevMessages => [...prevMessages, response.message]);
          setNewMessage('');
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error(`Failed to send message: ${error.message}`);
      setIsUploading(false);
    }
  };

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    // Check file sizes (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    const validFiles = files.filter(file => {
      if (file.size > maxSize) {
        toast.error(`File ${file.name} is too large (max 10MB)`);
        return false;
      }
      return true;
    });

    setSelectedFiles(prev => [...prev, ...validFiles]);
    
    // Show special notification for NDA files
    const ndaFiles = validFiles.filter(file => 
      file.name.toLowerCase().includes('nda') || 
      file.name.toLowerCase().includes('agreement')
    );
    
    if (ndaFiles.length > 0) {
      toast.success(`📋 ${ndaFiles.length} legal document(s) selected for secure sharing`);
    } else {
      toast.success(`${validFiles.length} file(s) selected`);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const files = Array.from(e.dataTransfer.files);
      const event = { target: { files } };
      handleFileSelect(event);
    }
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (fileType, fileName) => {
    if (fileName?.toLowerCase().includes('nda') || fileName?.toLowerCase().includes('agreement')) {
      return <Shield className="w-4 h-4 text-green-500" />;
    }
    if (fileType?.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (fileType?.startsWith('video/')) return <Video className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const handleDownloadFile = (fileId, fileName) => {
    const downloadUrl = fileAPI.getDownloadUrl(fileId);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Show special message for NDA downloads
    if (fileName?.toLowerCase().includes('nda')) {
      toast.info('📋 NDA document downloaded. Please review and return signed copy.');
    }
  };

  const isNDAFile = (fileName) => {
    return fileName?.toLowerCase().includes('nda') || 
           fileName?.toLowerCase().includes('agreement') ||
           fileName?.toLowerCase().includes('contract');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-700 dark:border-gray-800 transition-colors duration-300">
        <h3 className="font-semibold text-white">Team Chat</h3>
        <p className="text-sm text-gray-400 dark:text-gray-500 transition-colors">
          {messages.length} messages • Secure file sharing enabled
        </p>
      </div>

      {/* Messages */}
      <div 
        className={`flex-1 overflow-y-auto p-4 space-y-4 ${dragActive ? 'bg-blue-500/10 border-2 border-dashed border-blue-500' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {dragActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-blue-500/20 backdrop-blur-sm z-10 rounded-lg">
            <div className="text-center">
              <Upload className="w-12 h-12 text-blue-400 mx-auto mb-2" />
              <p className="text-blue-300 font-medium">Drop files here to share</p>
              <p className="text-blue-400 text-sm">Including NDAs, contracts, and documents</p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg._id || msg.id} className="space-y-2">
            <div className="flex items-center space-x-2">
              <Badge 
                variant={msg.messageType === 'system' ? "destructive" : "outline"}
                className="text-xs"
              >
                {msg.userName || msg.user}
              </Badge>
              <span className="text-xs text-gray-400 dark:text-gray-500 transition-colors">
                {formatTime(msg.timestamp)}
              </span>
            </div>
            
            {msg.message && (
              <p className={`text-sm ${msg.messageType === 'system' ? 'text-yellow-400' : 'text-gray-300'}`}>
                {msg.message}
              </p>
            )}

            {msg.files && msg.files.length > 0 && (
              <div className="space-y-2">
                {msg.files.map((file, index) => (
                  <div key={index} className={`rounded-lg p-3 flex items-center justify-between transition-colors duration-300 ${
                    isNDAFile(file.fileName || file.name) 
                      ? 'bg-green-900/20 border border-green-500/30' 
                      : 'bg-gray-700 dark:bg-gray-800'
                  }`}>
                    <div className="flex items-center space-x-3">
                      {getFileIcon(file.fileType || file.type, file.fileName || file.name)}
                      <div>
                        <div className="flex items-center space-x-2">
                          <p className="text-sm font-medium text-white">{file.fileName || file.name}</p>
                          {isNDAFile(file.fileName || file.name) && (
                            <Badge variant="outline" className="text-xs border-green-500 text-green-400">
                              <FileCheck className="w-3 h-3 mr-1" />
                              Legal Document
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-400">{formatFileSize(file.fileSize || file.size)}</p>
                        {isNDAFile(file.fileName || file.name) && (
                          <p className="text-xs text-green-400 mt-1">🔒 Requires digital signature</p>
                        )}
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => file.fileName && handleDownloadFile(msg._id, file.fileName)}
                      disabled={!file.fileName}
                      className={isNDAFile(file.fileName || file.name) ? 'text-green-400 hover:text-green-300' : ''}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* File Upload Preview */}
      {selectedFiles.length > 0 && (
        <div className="p-4 border-t border-gray-700 dark:border-gray-800 space-y-2 transition-colors duration-300">
          <div className="flex items-center space-x-2">
            <p className="text-sm text-gray-400 dark:text-gray-500 transition-colors">
              Selected files:
            </p>
            {selectedFiles.some(file => isNDAFile(file.name)) && (
              <Badge variant="outline" className="text-xs border-green-500 text-green-400">
                <Shield className="w-3 h-3 mr-1" />
                Legal Documents
              </Badge>
            )}
          </div>
          {selectedFiles.map((file, index) => (
            <div key={index} className={`rounded-lg p-2 flex items-center justify-between transition-colors duration-300 ${
              isNDAFile(file.name) 
                ? 'bg-green-900/20 border border-green-500/30' 
                : 'bg-gray-700 dark:bg-gray-800'
            }`}>
              <div className="flex items-center space-x-2">
                {getFileIcon(file.type, file.name)}
                <div>
                  <p className="text-sm font-medium text-white">{file.name}</p>
                  <p className="text-xs text-gray-400">{formatFileSize(file.size)}</p>
                  {isNDAFile(file.name) && (
                    <p className="text-xs text-green-400">🔒 Secure legal document</p>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeFile(index)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Message Input */}
      <div className="p-4 border-t border-gray-700 dark:border-gray-800 transition-colors duration-300">
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="flex-shrink-0 border-gray-600 dark:border-gray-500 hover:bg-gray-700 dark:hover:bg-gray-800 transition-colors"
            disabled={isUploading}
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-gray-700 dark:bg-gray-800 border-gray-600 dark:border-gray-500 text-white transition-colors duration-300"
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            disabled={isUploading}
          />
          <Button
            onClick={handleSendMessage}
            disabled={(!newMessage.trim() && selectedFiles.length === 0) || isUploading}
            size="sm"
          >
            {isUploading ? 'Uploading...' : <Send className="w-4 h-4" />}
          </Button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          accept="*/*"
        />
        
        <div className="mt-2 text-xs text-gray-500 flex items-center space-x-4">
          <span>Drag & drop files or click to upload</span>
          <div className="flex items-center space-x-1">
            <Shield className="w-3 h-3 text-green-500" />
            <span className="text-green-400">NDA & contracts supported</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;