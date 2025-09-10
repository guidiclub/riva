import React from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { X } from 'lucide-react';
import { toast } from 'sonner';

const ErrorPopup = ({ 
  isOpen, 
  onClose, 
  title, 
  message, 
  primaryAction, 
  secondaryAction, 
  icon 
}) => {
  if (!isOpen) return null;

  const handlePrimaryAction = () => {
    toast.info(`${primaryAction} clicked - Redirecting to download page...`);
    onClose();
  };

  const handleSecondaryAction = () => {
    if (secondaryAction === 'Learn More') {
      toast.info('Opening help documentation...');
    } else {
      toast.info(`${secondaryAction} clicked`);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md bg-gray-800 border-gray-700 text-white shadow-2xl">
        <CardHeader className="relative">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="absolute right-0 top-0 text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </Button>
          
          <div className="flex items-center space-x-3">
            {icon}
            <div>
              <CardTitle className="text-lg font-semibold text-white">
                {title}
              </CardTitle>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <CardDescription className="text-gray-300 text-base leading-relaxed">
            {message}
          </CardDescription>
          
          <div className="flex flex-col space-y-3">
            <Button
              onClick={handlePrimaryAction}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium"
            >
              {primaryAction}
            </Button>
            
            <Button
              onClick={handleSecondaryAction}
              variant="outline"
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              {secondaryAction}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ErrorPopup;