import React from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { AlertTriangle, X, Download, Info } from 'lucide-react';

const GlobalErrorOverlay = ({ 
  isOpen, 
  onClose, 
  title, 
  message, 
  leftButtonText = "Learn more",
  rightButtonText = "Download now",
  onLeftClick,
  onRightClick,
  showCloseButton = true
}) => {
  if (!isOpen) return null;

  const handleLeftClick = () => {
    if (onLeftClick) onLeftClick();
    if (leftButtonText.toLowerCase().includes('dismiss')) {
      onClose();
    }
  };

  const handleRightClick = () => {
    if (onRightClick) onRightClick();
    // Don't auto-close on download, let user decide
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
      <Card className="w-full max-w-2xl bg-white dark:bg-gray-800 border-2 border-red-500 shadow-2xl animate-in fade-in-0 zoom-in-95 duration-300">
        <CardContent className="p-8">
          {showCloseButton && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="absolute right-4 top-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <X className="w-5 h-5" />
            </Button>
          )}

          <div className="flex items-start space-x-4 mb-6">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
                {title}
              </h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed">
                {message}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-end">
            <Button
              onClick={handleLeftClick}
              variant="outline"
              size="lg"
              className="flex-1 sm:flex-initial min-w-[140px] border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              {leftButtonText.toLowerCase().includes('learn') && <Info className="w-5 h-5 mr-2" />}
              {leftButtonText}
            </Button>
            
            <Button
              onClick={handleRightClick}
              size="lg"
              className="flex-1 sm:flex-initial min-w-[140px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold"
            >
              {rightButtonText.toLowerCase().includes('download') && <Download className="w-5 h-5 mr-2" />}
              {rightButtonText}
            </Button>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
              This error affects all participants in the room
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GlobalErrorOverlay;