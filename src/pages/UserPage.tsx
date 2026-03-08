/**
 * UserPage — demonstrates Sentry user identity APIs:
 *
 *   1. Sentry.setUser()     — attach user identity to all future events
 *   2. Sentry.setUser(null) — clear identity on logout
 *   3. User-scoped events   — errors/messages tagged with user info
 *   4. withScope            — temporary scope override for one event
 */

import { useState } from 'react';
import * as Sentry from '@sentry/react';
import { User, LogIn, LogOut, Send, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAuthStore, type User as AuthUser } from '@/stores/useAuthStore';
import { useToast } from '@/hooks/use-toast';

const DEMO_USERS: AuthUser[] = [
  { id: 'usr_001', name: 'Alice Johnson', email: 'alice@example.com', role: 'admin' },
  { id: 'usr_002', name: 'Bob Smith', email: 'bob@example.com', role: 'user' },
  { id: 'usr_003', name: 'Charlie Guest', email: 'charlie@example.com', role: 'guest' },
];

export function UserPage() {
  const { user, login, logout } = useAuthStore();
  const { toast } = useToast();
  const [customMessage, setCustomMessage] = useState('');

  function handleLogin(demoUser: AuthUser) {
    login(demoUser, `tok_demo_${demoUser.id}`);
    toast({ title: `Logged in as ${demoUser.name}`, description: 'Sentry user context is now set' });
  }

  function handleLogout() {
    logout();
    toast({ title: 'Logged out', description: 'Sentry user context cleared' });
  }

  function sendUserScopedMessage() {
    if (!customMessage.trim()) return;

    Sentry.withScope((scope) => {
      scope.setLevel('info');
      scope.setExtra('message.text', customMessage);
      scope.setExtra('message.sentAt', new Date().toISOString());
      if (user) {
        scope.setTag('user.name', user.name);
      }
      Sentry.captureMessage(`User message: ${customMessage}`, 'info');
    });

    toast({ title: 'Message sent to Sentry', description: customMessage });
    setCustomMessage('');
  }

  function triggerUserError() {
    Sentry.withScope((scope) => {
      if (user) {
        scope.setUser({ id: user.id, email: user.email, username: user.name });
        scope.setTag('triggered_by', user.id);
        scope.setContext('action', { type: 'manual_error', page: 'UserPage' });
      }
      Sentry.captureException(new Error(`Error triggered by ${user?.name ?? 'anonymous'}`));
    });
    toast({ title: 'Error sent', description: 'Check Sentry — the event will show this user', variant: 'destructive' });
  }

  const roleColors: Record<AuthUser['role'], 'sentry' | 'secondary' | 'outline'> = {
    admin: 'sentry',
    user: 'secondary',
    guest: 'outline',
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">User Context</h1>
        <p className="text-muted-foreground mt-1">
          Attach user identity to Sentry events so you can filter, search, and understand
          which users are affected by errors.
        </p>
      </div>

      <Card className={user ? 'border-green-500/40' : undefined}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4" /> Current Sentry User
            </CardTitle>
            <Badge variant={user ? 'success' : 'outline'}>
              {user ? 'Authenticated' : 'Anonymous'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {user ? (
            <div className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                <span className="text-muted-foreground">ID</span>
                <code className="font-mono text-xs">{user.id}</code>
                <span className="text-muted-foreground">Name</span>
                <span>{user.name}</span>
                <span className="text-muted-foreground">Email</span>
                <span>{user.email}</span>
                <span className="text-muted-foreground">Role</span>
                <Badge variant={roleColors[user.role]} className="w-fit">{user.role}</Badge>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout} className="mt-3 gap-1.5">
                <LogOut className="h-3.5 w-3.5" /> Logout
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No user set. All Sentry events from this session are anonymous.
              Log in below to attach user identity.
            </p>
          )}
        </CardContent>
      </Card>

      {!user && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LogIn className="h-4 w-4" /> Log in as Demo User
            </CardTitle>
            <CardDescription>
              Calls <code className="text-xs font-mono bg-muted px-1 rounded">Sentry.setUser()</code> with the selected
              user's data. All subsequent Sentry events will include this identity.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-3">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.id}
                  onClick={() => handleLogin(u)}
                  className="flex flex-col items-start rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-medium text-sm">{u.name}</span>
                    <Badge variant={roleColors[u.role]} className="text-[10px]">{u.role}</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground mt-0.5">{u.email}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {user && (
        <>
          <Separator />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-4 w-4" /> Send User-Scoped Message
              </CardTitle>
              <CardDescription>
                Uses <code className="text-xs font-mono bg-muted px-1 rounded">Sentry.withScope()</code> to attach
                extra context to a single event without modifying the global scope.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="custom-msg">Message</Label>
                <Input
                  id="custom-msg"
                  placeholder="Type a message to send to Sentry…"
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendUserScopedMessage()}
                />
              </div>
              <Button size="sm" onClick={sendUserScopedMessage} disabled={!customMessage.trim()} className="gap-1.5">
                <Send className="h-3.5 w-3.5" /> Send
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4" /> Trigger User-Tagged Error
              </CardTitle>
              <CardDescription>
                Sends an exception with the current user's identity attached.
                In Sentry, you'll see the user in the event detail and can search by email.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="destructive" size="sm" onClick={triggerUserError} className="gap-1.5">
                <Shield className="h-3.5 w-3.5" /> Trigger error as {user.name.split(' ')[0]}
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
