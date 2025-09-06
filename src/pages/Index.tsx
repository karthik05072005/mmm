import { useState, useEffect } from "react";
import WelcomeScreen from "@/components/WelcomeScreen";  
import ChatInterface from "@/components/ChatInterface";
import AuthScreen from "@/components/AuthScreen";
import { AuthModal } from "@/components/AuthModal";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const [currentView, setCurrentView] = useState<"welcome" | "chat" | "auth">("welcome");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { user, loading } = useAuth();

  // Listen for auth navigation events
  useEffect(() => {
    const handleNavigateToAuth = () => setCurrentView("auth");
    window.addEventListener('navigateToAuth', handleNavigateToAuth);
    return () => window.removeEventListener('navigateToAuth', handleNavigateToAuth);
  }, []);

  // Only auto-redirect to chat if user logs in from auth screen (not on page load)
  useEffect(() => {
    if (user && currentView === "auth") {
      setCurrentView("chat");
    }
  }, [user, currentView]);

  const handleStartChat = () => {
    setCurrentView("chat");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground font-poppins">පූරණය වෙමින්...</p>
        </div>
      </div>
    );
  }

  if (currentView === "chat") {
    return <ChatInterface onBack={() => setCurrentView("welcome")} />;
  }

  if (currentView === "auth") {
    return <AuthScreen onBack={() => setCurrentView("welcome")} />;
  }

  return (
    <>
      <WelcomeScreen onStartChat={handleStartChat} />
      <AuthModal 
        open={showAuthModal} 
        onOpenChange={(open) => {
          setShowAuthModal(open);
          if (!open && user) {
            setCurrentView("chat");
          }
        }} 
      />
    </>
  );
};

export default Index;
