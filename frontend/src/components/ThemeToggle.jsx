import React from 'react';
import { Button } from './ui/button';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      className="border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800"
    >
      {theme === 'light' ? (
        <>
          <Moon className="w-4 h-4 mr-2" />
          Dark
        </>
      ) : (
        <>
          <Sun className="w-4 h-4 mr-2" />
          Light
        </>
      )}
    </Button>
  );
};

export default ThemeToggle;