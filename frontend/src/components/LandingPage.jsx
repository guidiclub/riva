import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Badge } from './ui/badge';
import { 
  Video, 
  MessageSquare, 
  Globe, 
  Shield, 
  Users, 
  Code, 
  Headphones,
  FileText,
  Zap,
  Star,
  ArrowRight,
  CheckCircle,
  User
} from 'lucide-react';
import { toast } from 'sonner';
import { roomAPI, userAPI } from '../services/api';
import ThemeToggle from './ThemeToggle';
import FooterModal from './FooterModal';

const LandingPage = () => {
  const [roomId, setRoomId] = useState('');
  const [email, setEmail] = useState('');
  const [modalType, setModalType] = useState(null);
  const [isJoining, setIsJoining] = useState(false);
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');

  const handleJoin = async () => {
    if (!roomId.trim() || !email.trim() || !nickname.trim()) {
      toast.error('Please enter Room ID, corporate email, and nickname', {
        description: 'All fields are required to join a workspace'
      });
      return;
    }

    if (!email.includes('@')) {
      toast.error('Please enter a valid corporate email', {
        description: 'Email should contain @ symbol'
      });
      return;
    }

    if (nickname.trim().length < 2 || nickname.trim().length > 20) {
      toast.error('Nickname must be 2-20 characters', {
        description: 'Enter a valid display name'
      });
      return;
    }

    const userNickname = nickname.trim();
    setIsJoining(true);

    try {
      const cleanRoomId = roomId.replace('#', '');
      const response = await roomAPI.joinRoom(cleanRoomId, email, userNickname);

      if (response.success) {
        sessionStorage.setItem('currentUser', JSON.stringify({
          email,
          name: userNickname,
          roomId: cleanRoomId
        }));

        await userAPI.updatePreferences(email, { nickname: userNickname });

        navigate(`/room/${cleanRoomId}`);
        toast.success('Joined workspace successfully!');
      } else {
        toast.error('Failed to join room', {
          description: 'Room may not exist or you lack permissions'
        });
      }
    } catch (error) {
      console.error('Failed to join room:', error);

      if (error.message.includes('validation error') || error.message.includes('Field required') || error.message.includes('nickname')) {
        toast.error('Invalid input', {
          description: 'Check your Room ID, email, and nickname'
        });
      } else if (error.message.includes('Room not found')) {
        toast.error('Room not found', {
          description: 'The room ID you entered does not exist'
        });
      } else if (error.message.includes('already exists')) {
        toast.error('Room exists', {
          description: 'This room ID is already in use'
        });
      } else if (error.message.includes('Access denied')) {
        toast.error('Access denied', {
          description: 'Insufficient permissions to join this room'
        });
      } else {
        toast.error('Connection error', {
          description: 'Failed to join room. Please check your connection'
        });
      }
    } finally {
      setIsJoining(false);
    }
  };

  const openModal = (type) => {
    setModalType(type);
  };

  const closeModal = () => {
    setModalType(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-950 dark:to-indigo-950 transition-colors duration-300">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm sticky top-0 z-50 transition-colors duration-300">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
                <Video className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                LivaTalk
              </span>
            </div>
            <nav className="hidden md:flex items-center space-x-6">
              <a href="#features" className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">Features</a>
              <a href="#help" className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">Help Center</a>
              <button 
                onClick={() => openModal('contact')}
                className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
              >
                Contact
              </button>
              <ThemeToggle />
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <Badge className="mb-6 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors">
            <Zap className="w-4 h-4 mr-1" />
            AI-Powered Workspace
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6 leading-tight transition-colors">
            Next-Generation
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"> Video Collaboration</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-12 leading-relaxed transition-colors">
            Experience seamless video conferencing with real-time AI translation, 
            intelligent chat assistance, and enterprise-grade security features.
          </p>

          {/* Room Entry Card - UPDATED: Removed Create Room button and Telegram mentions */}
          <Card className="max-w-md mx-auto shadow-xl border-0 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm transition-colors duration-300">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-gray-800 dark:text-white transition-colors">Join Workspace</CardTitle>
              <CardDescription className="dark:text-gray-300 transition-colors">Enter your room details to get started</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors">Room ID *</label>
                <Input
                  type="text"
                  placeholder="e.g., #34"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="h-12 text-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors">Corporate Email *</label>
                <Input
                  type="email"
                  placeholder="guest@LivaTalk.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 text-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors">Nickname *</label>
                <Input
                  type="text"
                  placeholder="e.g., LivaUser"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={20}
                  className="h-12 text-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-colors"
                  required
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">Your display name for this room (required)</p>
              </div>
              <Button
                onClick={handleJoin}
                disabled={isJoining}
                className="w-full h-12 text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50"
              >
                {isJoining ? 'Joining...' : 'Join Now'}
                {!isJoining && <ArrowRight className="w-5 h-5 ml-2" />}
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white/50 dark:bg-gray-900/50 transition-colors duration-300">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 transition-colors">
              Platform Features
            </Badge>
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4 transition-colors">
              Built for Modern Teams
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto transition-colors">
              Everything you need for productive collaboration in one powerful platform
            </p>
          </div>
          <Tabs defaultValue="developers" className="max-w-6xl mx-auto">
            <TabsList className="h-14 items-center justify-center text-muted-foreground flex w-full mb-12 bg-gradient-to-r from-gray-800 to-gray-900 dark:from-gray-900 dark:to-black transition-all duration-300 border-0 rounded-full p-1 shadow-md">
              <TabsTrigger
                value="developers"
                className="flex-1 text-base py-4 px-6 font-medium transition-all duration-300 rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg dark:data-[state=active]:bg-gradient-to-r dark:data-[state=active]:from-blue-600 dark:data-[state=active]:to-indigo-600 dark:data-[state=active]:text-white text-gray-300 dark:text-gray-500 hover:bg-blue-500/20 dark:hover:bg-blue-400/20 hover:text-blue-100 dark:hover:text-blue-200"
              >
                <Code className="w-5 h-5 mr-3 flex-shrink-0" />
                <span className="whitespace-nowrap">For Developers</span>
              </TabsTrigger>
              <TabsTrigger
                value="users"
                className="flex-1 text-base py-4 px-6 font-medium transition-all duration-300 rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg dark:data-[state=active]:bg-gradient-to-r dark:data-[state=active]:from-blue-600 dark:data-[state=active]:to-indigo-600 dark:data-[state=active]:text-white text-gray-300 dark:text-gray-500 hover:bg-blue-500/20 dark:hover:bg-blue-400/20 hover:text-blue-100 dark:hover:text-blue-200"
              >
                <Users className="w-5 h-5 mr-3 flex-shrink-0" />
                <span className="whitespace-nowrap">For Users</span>
              </TabsTrigger>
              <TabsTrigger
                value="enterprise"
                className="flex-1 text-base py-4 px-6 font-medium transition-all duration-300 rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg dark:data-[state=active]:bg-gradient-to-r dark:data-[state=active]:from-blue-600 dark:data-[state=active]:to-indigo-600 dark:data-[state=active]:text-white text-gray-300 dark:text-gray-500 hover:bg-blue-500/20 dark:hover:bg-blue-400/20 hover:text-blue-100 dark:hover:text-blue-200"
              >
                <Shield className="w-5 h-5 mr-3 flex-shrink-0" />
                <span className="whitespace-nowrap">Enterprise</span>
              </TabsTrigger>
            </TabsList>
            <TabsContent value="developers" className="space-y-8">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center mb-4">
                      <Code className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">AI Code Assistant</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Integrated AI helps with code writing, debugging, and optimization
                    </CardDescription>
                  </CardHeader>
                </Card>
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center mb-4">
                      <Globe className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">Real-time Translation</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Break language barriers with live speech translation
                    </CardDescription>
                  </CardHeader>
                </Card>
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center mb-4">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">Smart Documentation</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Automatically generate and organize project documentation
                    </CardDescription>
                  </CardHeader>
                </Card>
              </div>
            </TabsContent>
            <TabsContent value="users" className="space-y-8">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center mb-4">
                      <Video className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">HD Video Conferencing</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Crystal clear video calls with advanced noise cancellation
                    </CardDescription>
                  </CardHeader>
                </Card>
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-green-500 rounded-lg flex items-center justify-center mb-4">
                      <MessageSquare className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">Smart Chat System</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Intelligent chat with file sharing and message threading
                    </CardDescription>
                  </CardHeader>
                </Card>
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-500 rounded-lg flex items-center justify-center mb-4">
                      <Headphones className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">Audio Enhancement</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Professional-grade audio with real-time processing
                    </CardDescription>
                  </CardHeader>
                </Card>
              </div>
            </TabsContent>
            <TabsContent value="enterprise" className="space-y-8">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-gray-700 to-gray-900 rounded-lg flex items-center justify-center mb-4">
                      <Shield className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">Enterprise Security</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      End-to-end encryption with compliance certifications
                    </CardDescription>
                  </CardHeader>
                </Card>
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-purple-500 rounded-lg flex items-center justify-center mb-4">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">Team Management</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Advanced user management and permission controls
                    </CardDescription>
                  </CardHeader>
                </Card>
                <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg flex items-center justify-center mb-4">
                      <Star className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="dark:text-white transition-colors">24/7 Support</CardTitle>
                    <CardDescription className="dark:text-gray-300 transition-colors">
                      Dedicated support team with priority response times
                    </CardDescription>
                  </CardHeader>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Help Center */}
      <section id="help" className="py-20 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-900 transition-colors duration-300">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 transition-colors">
              Help Center
            </Badge>
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4 transition-colors">
              AI Integration Guide
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto transition-colors">
              Complete guide to using our AI-powered features effectively
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <Accordion type="single" collapsible className="space-y-4">
              <AccordionItem value="getting-started" className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 rounded-lg px-6 transition-colors">
                <AccordionTrigger className="text-lg font-semibold hover:no-underline dark:text-white transition-colors">
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                    Getting Started with AI Features
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-gray-600 dark:text-gray-300 pt-4 transition-colors">
                  <div className="space-y-4">
                    <p>Our AI integration provides powerful features to enhance your workspace experience:</p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Real-time speech translation across 100+ languages</li>
                      <li>Intelligent code assistance and debugging</li>
                      <li>Automated meeting transcription and summaries</li>
                      <li>Smart file organization and search</li>
                    </ul>
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="ai-translation" className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 rounded-lg px-6 transition-colors">
                <AccordionTrigger className="text-lg font-semibold hover:no-underline dark:text-white transition-colors">
                  <div className="flex items-center">
                    <Globe className="w-5 h-5 text-blue-500 mr-3" />
                    AI Translation Setup
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-gray-600 dark:text-gray-300 pt-4 transition-colors">
                  <div className="space-y-4">
                    <p>To enable real-time translation:</p>
                    <ol className="list-decimal pl-6 space-y-2">
                      <li>Click the AI translation icon in the conference room</li>
                      <li>Grant microphone permissions when prompted</li>
                      <li>Select your source and target languages</li>
                      <li>Ensure you have the latest audio drivers installed</li>
                    </ol>
                    <div className="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-400 p-4 rounded transition-colors">
                      <p className="text-amber-800 dark:text-amber-300 font-medium transition-colors">Note: Some features may require additional driver installations for optimal performance.</p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="troubleshooting" className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 rounded-lg px-6 transition-colors">
                <AccordionTrigger className="text-lg font-semibold hover:no-underline dark:text-white transition-colors">
                  <div className="flex items-center">
                    <Headphones className="w-5 h-5 text-purple-500 mr-3" />
                    Audio & Driver Troubleshooting
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-gray-600 dark:text-gray-300 pt-4 transition-colors">
                  <div className="space-y-4">
                    <p>Common audio issues and solutions:</p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Ensure microphone permissions are granted</li>
                      <li>Check that your microphone is not muted</li>
                      <li>Update audio drivers to the latest version</li>
                      <li>Restart the application if audio issues persist</li>
                    </ul>
                    <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400 p-4 rounded transition-colors">
                      <p className="text-blue-800 dark:text-blue-300 font-medium transition-colors">If you encounter driver-related errors, our system will guide you through the installation process.</p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="file-sharing" className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 rounded-lg px-6 transition-colors">
                <AccordionTrigger className="text-lg font-semibold hover:no-underline dark:text-white transition-colors">
                  <div className="flex items-center">
                    <FileText className="w-5 h-5 text-green-500 mr-3" />
                    File Sharing & NDA Management
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-gray-600 dark:text-gray-300 pt-4 transition-colors">
                  <div className="space-y-4">
                    <p>Secure file sharing features:</p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Upload and share files of any type securely</li>
                      <li>Digital NDA signing with legal compliance</li>
                      <li>Encrypted file storage and transmission</li>
                      <li>Access control and permission management</li>
                    </ul>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 dark:bg-black text-white py-12 transition-colors duration-300">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <Video className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">LivaTalk</span>
              </div>
              <p className="text-gray-400">
                Next-generation video collaboration platform with AI-powered features.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <button 
                    onClick={() => openModal('features')}
                    className="hover:text-white transition-colors"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => openModal('pricing')}
                    className="hover:text-white transition-colors"
                  >
                    Pricing
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => openModal('api')}
                    className="hover:text-white transition-colors"
                  >
                    API
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <button 
                    onClick={() => openModal('documentation')}
                    className="hover:text-white transition-colors"
                  >
                    Documentation
                  </button>
                </li>
                <li><a href="#help" className="hover:text-white transition-colors">Help Center</a></li>
                <li>
                  <button 
                    onClick={() => openModal('contact')}
                    className="hover:text-white transition-colors"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <button 
                    onClick={() => openModal('about')}
                    className="hover:text-white transition-colors"
                  >
                    About
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => openModal('privacy')}
                    className="hover:text-white transition-colors"
                  >
                    Privacy
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => openModal('terms')}
                    className="hover:text-white transition-colors"
                  >
                    Terms
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 mt-8 text-center text-gray-400">
            <p>&copy; 2025 LivaTalk. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Footer Modal */}
      <FooterModal 
        isOpen={modalType !== null}
        onClose={closeModal}
        type={modalType}
      />
    </div>
  );
};

export default LandingPage;