import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Plus, ArrowLeft, Copy, Check, History, Play, UserPlus, Mail, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: number;
  email: string;
  displayName: string | null;
  isPremium: boolean;
  swipesUsedToday: number;
}

interface Group {
  id: number;
  name: string;
  inviteCode: string;
  ownerId: number;
}

interface GroupMember {
  id: number;
  userId: number;
  role: string;
  friend?: { id: number; displayName: string | null; email: string };
}

interface Decision {
  id: number;
  winningRestaurantName: string;
  participantCount: number;
  totalVotes: number;
  decidedAt: string;
}

interface Friend {
  id: number;
  userId: number;
  friendId: number;
  status: string;
  friend?: { id: number; displayName: string | null; email: string };
}

export default function Groups() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const userId = localStorage.getItem("userId");
  const [newGroupName, setNewGroupName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [showInviteDialog, setShowInviteDialog] = useState(false);

  const { data: user } = useQuery<User>({
    queryKey: ["/api/users", userId],
    enabled: !!userId,
  });

  const { data: groups = [] } = useQuery<Group[]>({
    queryKey: ["/api/groups/user", userId],
    enabled: !!userId,
  });

  const { data: friends = [] } = useQuery<Friend[]>({
    queryKey: ["/api/friends", userId],
    enabled: !!userId,
  });

  const { data: groupMembers = [] } = useQuery<GroupMember[]>({
    queryKey: ["/api/groups", selectedGroup?.id, "members"],
    enabled: !!selectedGroup,
  });

  const { data: history = [] } = useQuery<Decision[]>({
    queryKey: ["/api/groups", selectedGroup?.id, "history"],
    enabled: !!selectedGroup,
  });

  const createGroupMutation = useMutation({
    mutationFn: async (name: string) => {
      return apiRequest("POST", "/api/groups", { ownerId: parseInt(userId!), name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups/user", userId] });
      setNewGroupName("");
      toast({ title: "Group created!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create group", variant: "destructive" });
    },
  });

  const joinGroupMutation = useMutation({
    mutationFn: async (inviteCode: string) => {
      return apiRequest("POST", "/api/groups/join", { userId: parseInt(userId!), inviteCode });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups/user", userId] });
      setJoinCode("");
      toast({ title: "Joined group!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Invalid invite code", variant: "destructive" });
    },
  });

  const inviteToGroupMutation = useMutation({
    mutationFn: async ({ groupId, email }: { groupId: number; email: string }) => {
      return apiRequest("POST", `/api/groups/${groupId}/invite`, { email });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", selectedGroup?.id, "members"] });
      setInviteEmail("");
      setShowInviteDialog(false);
      toast({ title: "Friend invited to group!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to invite friend", variant: "destructive" });
    },
  });

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const startGroupSession = async (group: Group) => {
    try {
      const sessionId = crypto.randomUUID();
      localStorage.setItem("food_finder_session_id", sessionId);
      localStorage.setItem("current_group_id", group.id.toString());
      
      await apiRequest("POST", "/api/sessions", {
        sessionId,
        location: "Group Session",
        radius: 5,
        priceRange: "2,3",
        mode: "food"
      });
      
      // Create or get group session
      const groupSessionRes = await apiRequest("POST", `/api/groups/${group.id}/sessions`, { sessionId });
      const groupSession = await groupSessionRes.json();
      localStorage.setItem("current_group_session_id", groupSession.id.toString());
      
      // Initialize member status for individual picking phase
      await apiRequest("POST", `/api/groups/${group.id}/sessions/${groupSession.id}/member-status`, {
        userId: parseInt(userId!)
      });
      
      navigate("/cuisines");
    } catch (err) {
      toast({ title: "Error", description: "Failed to start group session", variant: "destructive" });
    }
  };

  if (!userId) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4 pb-24">
        <Card className="p-6 text-center">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Sign in Required</h2>
          <p className="text-muted-foreground mb-4">Create an account to use Group Mode</p>
          <Button onClick={() => navigate("/")}>Get Started</Button>
        </Card>
      </div>
    );
  }

  if (!user?.isPremium) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4 pb-24">
        <Card className="p-6 text-center max-w-md">
          <Crown className="w-12 h-12 text-primary mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Premium Feature</h2>
          <p className="text-muted-foreground mb-4">
            Upgrade to Premium for $2.99 to unlock Group Mode - invite friends and swipe together until you find a restaurant you all love!
          </p>
          <Button onClick={() => navigate("/store")} data-testid="button-upgrade-groups">
            <Crown className="w-4 h-4 mr-2" /> Upgrade to Premium
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-4 pb-24">
      <div className="max-w-lg mx-auto">
        <header className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate("/home")} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold text-white">Group Mode</h1>
            <p className="text-muted-foreground">Swipe together, match together</p>
          </div>
        </header>

        <Tabs defaultValue="groups" className="space-y-4">
          <TabsList className="w-full">
            <TabsTrigger value="groups" className="flex-1" data-testid="tab-groups">
              <Users className="w-4 h-4 mr-2" /> My Groups
            </TabsTrigger>
            <TabsTrigger value="friends" className="flex-1" data-testid="tab-friends">
              <UserPlus className="w-4 h-4 mr-2" /> Friends
            </TabsTrigger>
            <TabsTrigger value="join" className="flex-1" data-testid="tab-join">
              <Plus className="w-4 h-4 mr-2" /> Join
            </TabsTrigger>
          </TabsList>

          <TabsContent value="groups" className="space-y-4">
            <Dialog>
              <DialogTrigger asChild>
                <Button className="w-full" data-testid="button-create-group">
                  <Plus className="w-4 h-4 mr-2" /> Create New Group
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create a Group</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <Input
                    placeholder="Group name (e.g., Friday Night Crew)"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    data-testid="input-group-name"
                  />
                  <Button
                    className="w-full"
                    onClick={() => createGroupMutation.mutate(newGroupName)}
                    disabled={!newGroupName || createGroupMutation.isPending}
                    data-testid="button-confirm-create"
                  >
                    {createGroupMutation.isPending ? "Creating..." : "Create Group"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <AnimatePresence>
              {groups.length === 0 ? (
                <Card className="p-8 text-center">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No groups yet. Create one to get started!</p>
                </Card>
              ) : (
                groups.map((group, index) => (
                  <motion.div
                    key={group.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card 
                      className="p-4"
                      data-testid={`card-group-${group.id}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="font-bold text-foreground">{group.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              Code: {group.inviteCode}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2"
                              onClick={() => copyInviteCode(group.inviteCode)}
                              data-testid={`button-copy-${group.id}`}
                            >
                              {copiedCode === group.inviteCode ? (
                                <Check className="w-3 h-3 text-primary" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setSelectedGroup(group);
                            setShowInviteDialog(true);
                          }}
                          data-testid={`button-invite-${group.id}`}
                        >
                          <Mail className="w-4 h-4 mr-1" /> Invite
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setSelectedGroup(group)}
                          data-testid={`button-history-${group.id}`}
                        >
                          <History className="w-4 h-4 mr-1" /> History
                        </Button>
                        <Button 
                          size="sm"
                          onClick={() => startGroupSession(group)}
                          data-testid={`button-start-${group.id}`}
                        >
                          <Play className="w-4 h-4 mr-1" /> Start Swiping
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="friends" className="space-y-4">
            <AddFriendSection userId={parseInt(userId)} />
            
            {friends.length === 0 ? (
              <Card className="p-8 text-center">
                <UserPlus className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No friends yet. Add friends by their email!</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {friends.map((friendship) => (
                  <Card key={friendship.id} className="p-4" data-testid={`card-friend-${friendship.id}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-foreground">
                          {friendship.friend?.displayName || friendship.friend?.email}
                        </p>
                        <p className="text-xs text-muted-foreground">{friendship.friend?.email}</p>
                      </div>
                      <Badge variant="secondary">{friendship.status}</Badge>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="join">
            <Card className="p-6">
              <h3 className="font-bold mb-4">Join a Group</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Enter the 6-character invite code shared by a group member.
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="ABC123"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="uppercase"
                  data-testid="input-join-code"
                />
                <Button
                  onClick={() => joinGroupMutation.mutate(joinCode)}
                  disabled={joinCode.length !== 6 || joinGroupMutation.isPending}
                  data-testid="button-join-group"
                >
                  {joinGroupMutation.isPending ? "Joining..." : "Join"}
                </Button>
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Invite Dialog */}
        <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite Friend to {selectedGroup?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <p className="text-sm text-muted-foreground">
                Enter your friend's email address to invite them to this group.
              </p>
              <Input
                type="email"
                placeholder="friend@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                data-testid="input-invite-email"
              />
              <Button
                className="w-full"
                onClick={() => selectedGroup && inviteToGroupMutation.mutate({ groupId: selectedGroup.id, email: inviteEmail })}
                disabled={!inviteEmail || inviteToGroupMutation.isPending}
                data-testid="button-send-invite"
              >
                {inviteToGroupMutation.isPending ? "Inviting..." : "Send Invite"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {selectedGroup && history.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-bold mb-4 text-foreground">Decision History</h3>
            <div className="space-y-3">
              {history.map((decision) => (
                <Card key={decision.id} className="p-4" data-testid={`card-decision-${decision.id}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-foreground">{decision.winningRestaurantName}</p>
                      <p className="text-xs text-muted-foreground">
                        {decision.participantCount} voters · {decision.totalVotes} votes
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(decision.decidedAt).toLocaleDateString()}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AddFriendSection({ userId }: { userId: number }) {
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const addFriendMutation = useMutation({
    mutationFn: async (friendEmail: string) => {
      return apiRequest("POST", "/api/friends/add", { userId, friendEmail });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friends", userId.toString()] });
      setEmail("");
      toast({ title: "Friend request sent!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to add friend", variant: "destructive" });
    },
  });

  return (
    <Card className="p-4">
      <h3 className="font-bold mb-3">Add Friend</h3>
      <div className="flex gap-2">
        <Input
          type="email"
          placeholder="friend@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          data-testid="input-add-friend-email"
        />
        <Button
          onClick={() => addFriendMutation.mutate(email)}
          disabled={!email || addFriendMutation.isPending}
          data-testid="button-add-friend"
        >
          <UserPlus className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}
