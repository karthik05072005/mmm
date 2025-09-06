import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Mail, Lock, User, Chrome, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AuthScreenProps {
  onBack: () => void;
}

const AuthScreen = ({ onBack }: AuthScreenProps) => {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, loading } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validateForm = (isSignUp: boolean = false) => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.email) {
      newErrors.email = 'ඊමේල් ලිපිනය අවශ්‍යයි';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'වලංගු ඊමේල් ලිපිනයක් ඇතුළත් කරන්න';
    }
    
    if (!formData.password) {
      newErrors.password = 'මුරපදය අවශ්‍යයි';
    } else if (formData.password.length < 6) {
      newErrors.password = 'මුරපදය අවම වශයෙන් අක්ෂර 6ක් විය යුතුය';
    }
    
    if (isSignUp) {
      if (!formData.name.trim()) {
        newErrors.name = 'නම අවශ්‍යයි';
      }
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'මුරපදය නැවත ඇතුළත් කරන්න';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'මුරපද නොගැලපේ';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setIsLoading(true);
    try {
      await signInWithEmail(formData.email, formData.password);
      // Success is handled by the useAuth hook
    } catch (error: any) {
      console.error('Sign in error:', error);
      toast.error('ලොගින් වීමේදී දෝෂයක් ඇතිවිය');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(true)) return;
    
    setIsLoading(true);
    try {
      await signUpWithEmail(formData.email, formData.password, formData.name);
      // Success is handled by the useAuth hook
    } catch (error: any) {
      console.error('Sign up error:', error);
      toast.error('ගිණුම් සෑදීමේදී දෝෂයක් ඇතිවිය');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      await signInWithGoogle();
      // Success is handled by the useAuth hook
    } catch (error: any) {
      console.error('Google sign in error:', error);
      toast.error('Google ලොගින් අසාර්ථකයි');
    } finally {
      setIsLoading(false);
    }
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const isFormLoading = isLoading || loading;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-accent/10">
      <div className="w-full max-w-md animate-fade-in">
        <Button 
          variant="ghost" 
          onClick={onBack}
          className="mb-6 hover:bg-muted"
          disabled={isFormLoading}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          නැවත ආපසු
        </Button>

        <Card className="shadow-lg border-0 bg-card/80 backdrop-blur-sm">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-2xl font-bold font-poppins">
              ඔබේ ගිණුමට ඇතුළු වන්න
            </CardTitle>
            <CardDescription className="font-poppins">
              ඔබේ චැට් ඉතිහාසය සුරකින්න සහ වැඩි විශේෂාංග භාවිතා කරන්න
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Google Sign In */}
            <Button
              onClick={handleGoogleSignIn}
              disabled={isFormLoading}
              variant="outline"
              className="w-full py-6 text-base font-poppins border-primary/20 hover:bg-primary/5"
            >
              <Chrome className="w-5 h-5 mr-3" />
              {isFormLoading ? 'කරුණාකර රැඳී සිටින්න...' : 'Google සමඟ ඇතුළු වන්න'}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator className="w-full" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground font-poppins">
                  හෝ
                </span>
              </div>
            </div>

            {/* Email/Password Tabs */}
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin" className="font-poppins">ලොගින්</TabsTrigger>
                <TabsTrigger value="signup" className="font-poppins">ගිණුම් සෑදීම</TabsTrigger>
              </TabsList>
              
              <TabsContent value="signin" className="space-y-4 mt-6">
                <form onSubmit={handleEmailSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        type="email"
                        placeholder="ඔබේ ඊමේල් ලිපිනය"
                        value={formData.email}
                        onChange={(e) => updateFormData('email', e.target.value)}
                        className={cn("pl-10 py-6 font-poppins", errors.email && "border-destructive")}
                        disabled={isFormLoading}
                        required
                      />
                    </div>
                    {errors.email && <p className="text-sm text-destructive font-poppins">{errors.email}</p>}
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="ඔබේ මුරපදය"
                        value={formData.password}
                        onChange={(e) => updateFormData('password', e.target.value)}
                        className={cn("pl-10 pr-10 py-6 font-poppins", errors.password && "border-destructive")}
                        disabled={isFormLoading}
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={isFormLoading}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {errors.password && <p className="text-sm text-destructive font-poppins">{errors.password}</p>}
                  </div>

                  <Button
                    type="submit"
                    disabled={isFormLoading}
                    className="w-full py-6 text-base font-poppins bg-primary hover:bg-primary/90"
                  >
                    {isFormLoading ? 'ඇතුළු වෙමින්...' : 'ඇතුළු වන්න'}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="signup" className="space-y-4 mt-6">
                <form onSubmit={handleEmailSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        type="text"
                        placeholder="ඔබේ නම"
                        value={formData.name}
                        onChange={(e) => updateFormData('name', e.target.value)}
                        className={cn("pl-10 py-6 font-poppins", errors.name && "border-destructive")}
                        disabled={isFormLoading}
                        required
                      />
                    </div>
                    {errors.name && <p className="text-sm text-destructive font-poppins">{errors.name}</p>}
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        type="email"
                        placeholder="ඔබේ ඊමේල් ලිපිනය"
                        value={formData.email}
                        onChange={(e) => updateFormData('email', e.target.value)}
                        className={cn("pl-10 py-6 font-poppins", errors.email && "border-destructive")}
                        disabled={isFormLoading}
                        required
                      />
                    </div>
                    {errors.email && <p className="text-sm text-destructive font-poppins">{errors.email}</p>}
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="මුරපදය"
                        value={formData.password}
                        onChange={(e) => updateFormData('password', e.target.value)}
                        className={cn("pl-10 pr-10 py-6 font-poppins", errors.password && "border-destructive")}
                        disabled={isFormLoading}
                        required
                        minLength={6}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={isFormLoading}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {errors.password && <p className="text-sm text-destructive font-poppins">{errors.password}</p>}
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="මුරපදය නැවත ඇතුළත් කරන්න"
                        value={formData.confirmPassword}
                        onChange={(e) => updateFormData('confirmPassword', e.target.value)}
                        className={cn("pl-10 pr-10 py-6 font-poppins", errors.confirmPassword && "border-destructive")}
                        disabled={isFormLoading}
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        disabled={isFormLoading}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {errors.confirmPassword && <p className="text-sm text-destructive font-poppins">{errors.confirmPassword}</p>}
                  </div>

                  <Button
                    type="submit"
                    disabled={isFormLoading}
                    className="w-full py-6 text-base font-poppins bg-primary hover:bg-primary/90"
                  >
                    {isFormLoading ? 'ගිණුම සාදමින්...' : 'ගිණුම සාදන්න'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="text-center text-sm text-muted-foreground font-poppins">
              <p>ලොගින් වීමෙන්, ඔබ ඔබේ චැට් ඉතිහාසය සුරැකීමට සහ</p>
              <p>අමතර විශේෂාංග භාවිතා කිරීමට හැකි වෙයි.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthScreen;