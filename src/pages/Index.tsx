import { useState } from "react";
import WelcomeScreen from "@/components/WelcomeScreen";  
import ChatInterface from "@/components/ChatInterface";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const [currentView, setCurrentView] = useState<"welcome" | "chat">("welcome");
  const { user, loading } = useAuth();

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

  return <WelcomeScreen onStartChat={handleStartChat} />;
};

export default Index;
