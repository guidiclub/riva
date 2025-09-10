import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Code, 
  Shield, 
  FileText, 
  Mail, 
  Phone, 
  MapPin,
  ExternalLink,
  Globe,
  Users,
  Zap
} from 'lucide-react';

const FooterModal = ({ isOpen, onClose, type }) => {
  const getModalContent = () => {
    switch (type) {
      case 'features':
        return {
          title: 'Platform Features',
          content: (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                      <Code className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold">AI Code Assistant</h4>
                      <p className="text-sm text-muted-foreground">Real-time coding help and debugging</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-500 rounded-lg flex items-center justify-center">
                      <Globe className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold">Live Translation</h4>
                      <p className="text-sm text-muted-foreground">100+ languages supported</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                      <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold">Enterprise Security</h4>
                      <p className="text-sm text-muted-foreground">End-to-end encryption</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold">Team Collaboration</h4>
                      <p className="text-sm text-muted-foreground">Advanced workspace management</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 p-4 rounded-lg">
                <Badge className="mb-2 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                  <Zap className="w-3 h-3 mr-1" />
                  Coming Soon
                </Badge>
                <p className="text-sm">Advanced AI meeting summaries, smart scheduling, and workflow automation.</p>
              </div>
            </div>
          )
        };
        
      case 'pricing':
        return {
          title: 'Pricing Plans',
          content: (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border rounded-lg p-4 space-y-3">
                  <Badge variant="outline">Free</Badge>
                  <div>
                    <h4 className="text-2xl font-bold">$0</h4>
                    <p className="text-sm text-muted-foreground">per user/month</p>
                  </div>
                  <ul className="text-sm space-y-1">
                    <li>• Up to 3 participants</li>  
                    <li>• 40-minute meetings</li>
                    <li>• Basic AI translation</li>
                  </ul>
                </div>
                <div className="border-2 border-blue-500 rounded-lg p-4 space-y-3 relative">
                  <Badge className="bg-blue-500">Popular</Badge>
                  <div>
                    <h4 className="text-2xl font-bold">$19</h4>
                    <p className="text-sm text-muted-foreground">per user/month</p>
                  </div>
                  <ul className="text-sm space-y-1">
                    <li>• Up to 100 participants</li>
                    <li>• Unlimited meeting time</li>
                    <li>• Advanced AI features</li>
                    <li>• Cloud recording</li>
                  </ul>
                </div>
                <div className="border rounded-lg p-4 space-y-3">
                  <Badge variant="outline">Enterprise</Badge>
                  <div>
                    <h4 className="text-2xl font-bold">Custom</h4>
                    <p className="text-sm text-muted-foreground">contact sales</p>
                  </div>
                  <ul className="text-sm space-y-1">
                    <li>• Unlimited participants</li>
                    <li>• Custom integrations</li>
                    <li>• Priority support</li>
                    <li>• SSO & compliance</li>
                  </ul>
                </div>
              </div>
            </div>
          )
        };
        
      case 'api':
        return {
          title: 'Developer API',
          content: (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-900 dark:to-blue-950/20 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">RESTful API</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  Integrate LivaTalk features into your applications with our comprehensive API.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">REST</Badge>
                  <Badge variant="outline">WebSocket</Badge>
                  <Badge variant="outline">GraphQL</Badge>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-medium">Room Management API</h4>
                  <p className="text-sm text-muted-foreground">Create and manage video conference rooms</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">POST /api/rooms</code>
                </div>
                
                <div className="border-l-4 border-green-500 pl-4">
                  <h4 className="font-medium">AI Translation API</h4>
                  <p className="text-sm text-muted-foreground">Real-time language translation services</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">POST /api/translate</code>
                </div>
                
                <div className="border-l-4 border-purple-500 pl-4">
                  <h4 className="font-medium">Chat & File Sharing</h4>
                  <p className="text-sm text-muted-foreground">Messaging and document management</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">POST /api/messages</code>
                </div>
              </div>
              
              <Button variant="outline" className="w-full">
                <ExternalLink className="w-4 h-4 mr-2" />
                View Full Documentation
              </Button>
            </div>
          )
        };
        
      case 'documentation':
        return {
          title: 'Documentation',
          content: (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h4 className="font-semibold">Getting Started</h4>
                  <ul className="text-sm space-y-2">
                    <li className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-blue-500" />
                      <span>Quick Start Guide</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-green-500" />
                      <span>Installation Instructions</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-purple-500" />
                      <span>Configuration Options</span>
                    </li>
                  </ul>
                </div>
                <div className="space-y-3">
                  <h4 className="font-semibold">Advanced Topics</h4>
                  <ul className="text-sm space-y-2">
                    <li className="flex items-center space-x-2">
                      <Code className="w-4 h-4 text-orange-500" />
                      <span>Custom Integrations</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <Shield className="w-4 h-4 text-red-500" />
                      <span>Security Best Practices</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <Globe className="w-4 h-4 text-teal-500" />
                      <span>Multi-language Setup</span>
                    </li>
                  </ul>
                </div>
              </div>
              
              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-medium mb-2">Need Help?</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  Our support team is available 24/7 to help you integrate and optimize LivaTalk.
                </p>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline">
                    Live Chat
                  </Button>
                  <Button size="sm" variant="outline">
                    Submit Ticket
                  </Button>
                </div>
              </div>
            </div>
          )
        };
        
      case 'contact':
        return {
          title: 'Contact Us',
          content: (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-semibold">Get in Touch</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <Mail className="w-5 h-5 text-blue-500" />
                      <div>
                        <p className="font-medium">Email</p>
                        <p className="text-sm text-muted-foreground">support@livatalk.org</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Phone className="w-5 h-5 text-green-500" />
                      <div>
                        <p className="font-medium">Phone</p>
                        <p className="text-sm text-muted-foreground">+1 (555) 123-4567</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <MapPin className="w-5 h-5 text-purple-500" />
                      <div>
                        <p className="font-medium">Address</p>
                        <p className="text-sm text-muted-foreground">
                          123 Tech Street<br />
                          San Francisco, CA 94105
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-semibold">Office Hours</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Monday - Friday</span>
                      <span>9:00 AM - 6:00 PM PST</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Saturday</span>
                      <span>10:00 AM - 4:00 PM PST</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sunday</span>
                      <span>Closed</span>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <h5 className="font-medium mb-2">Emergency Support</h5>
                    <p className="text-sm text-muted-foreground">
                      For critical issues, our emergency support is available 24/7 for enterprise customers.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <Button className="flex-1">
                  <Mail className="w-4 h-4 mr-2" />
                  Send Message
                </Button>
                <Button variant="outline" className="flex-1">
                  <Phone className="w-4 h-4 mr-2" />
                  Schedule Call
                </Button>
              </div>
            </div>
          )
        };
        
      case 'about':
        return {
          title: 'About LivaTalk',
          content: (
            <div className="space-y-6">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center mx-auto">
                  <Globe className="w-8 h-8 text-white" />
                </div>
                <h4 className="text-xl font-bold">Building the Future of Communication</h4>
                <p className="text-muted-foreground">
                  LivaTalk is pioneering the next generation of video collaboration platforms, 
                  combining cutting-edge AI technology with intuitive user experiences.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div className="space-y-2">
                  <div className="text-2xl font-bold text-blue-600">500K+</div>
                  <div className="text-sm text-muted-foreground">Active Users</div>
                </div>
                <div className="space-y-2">
                  <div className="text-2xl font-bold text-green-600">100+</div>
                  <div className="text-sm text-muted-foreground">Countries</div>
                </div>
                <div className="space-y-2">
                  <div className="text-2xl font-bold text-purple-600">99.9%</div>
                  <div className="text-sm text-muted-foreground">Uptime</div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h5 className="font-semibold">Our Mission</h5>
                <p className="text-sm text-muted-foreground">
                  To break down communication barriers and enable seamless collaboration across 
                  languages, time zones, and cultures through innovative AI-powered technology.
                </p>
                
                <h5 className="font-semibold">Founded</h5>
                <p className="text-sm text-muted-foreground">
                  Established in 2023 by a team of former Google, Microsoft, and Zoom engineers 
                  passionate about revolutionizing digital communication.
                </p>
              </div>
            </div>
          )
        };
        
      case 'privacy':
        return {
          title: 'Privacy Policy',
          content: (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-lg mb-2">Information We Collect</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    LivaTalk collects information to provide better services to our users. We collect information in the following ways:
                  </p>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
                    <li>Account information (name, email address, phone number)</li>
                    <li>Meeting and communication data (video, audio, chat messages)</li>
                    <li>Technical information (device type, browser, IP address)</li>
                    <li>Usage analytics and performance metrics</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">How We Use Your Information</h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
                    <li>Provide and maintain our video conferencing services</li>
                    <li>Process payments and manage your account</li>
                    <li>Improve our AI translation and communication features</li>
                    <li>Send important service updates and notifications</li>
                    <li>Analyze usage patterns to enhance user experience</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Data Security</h4>
                  <p className="text-sm text-muted-foreground">
                    We implement industry-standard security measures including end-to-end encryption for all communications, 
                    secure data centers, regular security audits, and compliance with GDPR, CCPA, and other privacy regulations.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Your Rights</h4>
                  <p className="text-sm text-muted-foreground mb-2">You have the right to:</p>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
                    <li>Access and update your personal information</li>
                    <li>Delete your account and associated data</li>
                    <li>Export your data in a portable format</li>
                    <li>Opt-out of marketing communications</li>
                    <li>Request correction of inaccurate information</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Contact Us</h4>
                  <p className="text-sm text-muted-foreground">
                    If you have questions about this Privacy Policy, please contact us at:
                    <br />
                    <strong>Email:</strong> privacy@livatalk.org
                    <br />
                    <strong>Address:</strong> LivaTalk Inc., 1 Hacker Way, Menlo Park, CA 94025
                  </p>
                </div>
                
                <div className="border-t pt-4">
                  <p className="text-xs text-muted-foreground">
                    Last updated: January 15, 2025. This Privacy Policy may be updated periodically. 
                    We will notify users of any material changes via email or through our platform.
                  </p>
                </div>
              </div>
            </div>
          )
        };
        
      case 'terms':
        return {
          title: 'Terms of Service',
          content: (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-lg mb-2">Acceptance of Terms</h4>
                  <p className="text-sm text-muted-foreground">
                    By accessing and using LivaTalk's video conferencing platform, you accept and agree to be bound by 
                    the terms and provision of this agreement. These Terms of Service govern your use of all LivaTalk services.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Service Description</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    LivaTalk provides cloud-based video conferencing and collaboration services including:
                  </p>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
                    <li>HD video and audio conferencing</li>
                    <li>Real-time AI-powered language translation</li>
                    <li>Screen sharing and file collaboration</li>
                    <li>Chat messaging and file sharing</li>
                    <li>Recording and transcription services</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">User Responsibilities</h4>
                  <p className="text-sm text-muted-foreground mb-2">You agree to:</p>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
                    <li>Use the service lawfully and in accordance with these terms</li>
                    <li>Provide accurate and complete registration information</li>
                    <li>Maintain the security of your account credentials</li>
                    <li>Respect other users' privacy and intellectual property</li>
                    <li>Not use the service for harassment, spam, or illegal activities</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Service Availability</h4>
                  <p className="text-sm text-muted-foreground">
                    We strive to maintain 99.9% uptime but cannot guarantee uninterrupted service. 
                    Scheduled maintenance will be announced in advance. We reserve the right to modify 
                    or discontinue services with reasonable notice.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Payment and Billing</h4>
                  <p className="text-sm text-muted-foreground">
                    Subscription fees are billed in advance. All fees are non-refundable except as required by law. 
                    We may change pricing with 30 days notice. Failure to pay may result in service suspension.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Limitation of Liability</h4>
                  <p className="text-sm text-muted-foreground">
                    LivaTalk shall not be liable for any indirect, incidental, special, consequential, or punitive damages. 
                    Our total liability shall not exceed the amount paid by you for the service in the preceding 12 months.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-lg mb-2">Termination</h4>
                  <p className="text-sm text-muted-foreground">
                    Either party may terminate this agreement at any time. Upon termination, your access to the service 
                    will cease, and we may delete your data after a reasonable retention period.
                  </p>
                </div>
                
                <div className="border-t pt-4">
                  <p className="text-xs text-muted-foreground">
                    Last updated: January 15, 2025. These Terms of Service are governed by the laws of California, USA. 
                    Any disputes will be resolved through binding arbitration in San Francisco County.
                  </p>
                </div>
              </div>
            </div>
          )
        };

      default:
        return {
          title: 'Information',
          content: <p>Content not found.</p>
        };
    }
  };

  const { title, content } = getModalContent();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogDescription>
            Learn more about LivaTalk platform and services
          </DialogDescription>
        </DialogHeader>
        <div className="mt-6">
          {content}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FooterModal;