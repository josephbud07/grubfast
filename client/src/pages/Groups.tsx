import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Plus, ArrowLeft, Copy, Check, History, Vote, UserPlus } from "lucide-react";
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
  plan: string;
  swipesUsedToday: number;
}

interface Group {
  id: number;
  name: string;
  inviteCode: string;
  ownerId: number;
}

interface Decision {
  id: number;
  winningRestaurantName: string;
  participantCount: number;
  totalVotes: number;
  decidedAt: string;
}

export default function Groups() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const userId = localStorage.getItem("userId");
  const [newGroupName, setNewGroupName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

  const { data: user } = useQuery<User>({
    queryKey: ["/api/users", userId],
    enabled: !!userId,
  });

  const { data: groups = [] } = useQuery<Group[]>({
    queryKey: ["/api/groups/user", userId],
    enabled: !!userId,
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

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (!userId) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="p-6 text-center">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Sign in Required</h2>
          <p className="text-muted-foreground mb-4">Create an account to use Groups</p>
          <Button onClick={() => navigate("/")}>Get Started</Button>
        </Card>
      </div>
    );
  }

  if (user?.plan !== "groups") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="p-6 text-center max-w-md">
          <Users className="w-12 h-12 text-primary mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Groups Plan Required</h2>
          <p className="text-muted-foreground mb-4">
            Upgrade to the Groups plan to create voting groups with friends and make decisions together.
          </p>
          <Button onClick={() => navigate("/subscription")} data-testid="button-upgrade-groups">
            Upgrade Now
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="max-w-lg mx-auto">
        <header className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold text-white">Groups</h1>
            <p className="text-muted-foreground">Vote together, decide together</p>
          </div>
        </header>

        <Tabs defaultValue="groups" className="space-y-4">
          <TabsList className="w-full">
            <TabsTrigger value="groups" className="flex-1" data-testid="tab-groups">
              <Users className="w-4 h-4 mr-2" /> My Groups
            </TabsTrigger>
            <TabsTrigger value="join" className="flex-1" data-testid="tab-join">
              <UserPlus className="w-4 h-4 mr-2" /> Join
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
                      className="p-4 cursor-pointer hover:border-primary/50 transition-all"
                      onClick={() => setSelectedGroup(group)}
                      data-testid={`card-group-${group.id}`}
                    >
                      <div className="flex items-center justify-between">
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
                              onClick={(e) => {
                                e.stopPropagation();
                                copyInviteCode(group.inviteCode);
                              }}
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
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" data-testid={`button-history-${group.id}`}>
                            <History className="w-4 h-4" />
                          </Button>
                          <Button size="sm" data-testid={`button-vote-${group.id}`}>
                            <Vote className="w-4 h-4 mr-1" /> Vote
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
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
