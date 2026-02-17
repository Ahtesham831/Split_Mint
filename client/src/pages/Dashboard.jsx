import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import CreateGroupModal from '../components/CreateGroupModal';
import EditProfileModal from '../components/EditProfileModal';
import GroupList from '../components/GroupList';
import { cn } from '../lib/utils';
import { Plus, Settings, TrendingUp, TrendingDown, Wallet, LogOut, Loader2, ArrowUpRight, ArrowDownLeft, Users, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import axios from 'axios';
import API_URL from '../config';

export default function Dashboard() {
    const { user, logout } = useAuth();
    const [groups, setGroups] = useState([]);
    const [recentExpenses, setRecentExpenses] = useState([]);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [loading, setLoading] = useState(true);

    // Stats
    const [totalBalance, setTotalBalance] = useState(0);
    const [toPay, setToPay] = useState(0);
    const [toReceive, setToReceive] = useState(0);
    const [availableBalance, setAvailableBalance] = useState(0);
    const [groupStats, setGroupStats] = useState({});
    const [friendBalances, setFriendBalances] = useState({});

    useEffect(() => {
        fetchDashboardData();
    }, [user]);

    const fetchDashboardData = async () => {
        if (!user) return;
        try {
            const [groupsRes, expensesRes] = await Promise.all([
                axios.get(`${API_URL}/groups`),
                axios.get(`${API_URL}/expenses/my-expenses`)
            ]);

            setGroups(groupsRes.data);
            setRecentExpenses(expensesRes.data.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)); // Last 5
            calculateDashboardBalances(expensesRes.data, groupsRes.data, user._id);
        } catch (err) {
            console.error('Failed to fetch dashboard data', err);
        } finally {
            setLoading(false);
        }
    };

    const calculateDashboardBalances = (allExpenses, allGroups, userId) => {
        let pay = 0;
        let receive = 0;
        const groupStatsTemp = {};
        const friendStatsTemp = {}; // { 'Friend Name': amount }

        // 1. Initialize stats for each group
        allGroups.forEach(g => {
            const myMember = g.members.find(m => m.userId === userId);
            groupStatsTemp[g._id] = {
                initial: myMember ? myMember.initialBalance || 0 : 0,
                spent: 0,
                paid: 0,
                remaining: 0
            };
        });

        // 2. Iterate expenses
        allExpenses.forEach(exp => {
            if (groupStatsTemp[exp.groupId]) {
                const myShare = exp.myShare;

                if (exp.isPayer) {
                    // I paid, so I am owed (amount - myShare)
                    receive += (exp.amount - myShare);
                    groupStatsTemp[exp.groupId].paid += exp.amount;

                    exp.splits.forEach(split => {
                        // If I paid, and this split is not me, they owe me.
                        if (split.amount > 0 && split.memberId !== exp.payer.id) {
                            const friendName = split.name;
                            friendStatsTemp[friendName] = (friendStatsTemp[friendName] || 0) + split.amount;
                        }
                    });

                } else {
                    // I didn't pay, so I owe myShare to the Payer
                    pay += myShare;
                    const payerName = exp.payer.name;
                    friendStatsTemp[payerName] = (friendStatsTemp[payerName] || 0) - myShare;
                }
                groupStatsTemp[exp.groupId].spent += myShare;
            }
        });

        // 3. Aggregate totals
        let totalAvailable = 0;
        Object.values(groupStatsTemp).forEach(s => {
            s.remaining = s.initial - s.spent;
            totalAvailable += s.remaining;
        });

        setToPay(pay);
        setToReceive(receive);
        setTotalBalance(receive - pay); // Keep this for internal logic if needed, or remove? I'll keep it.
        setAvailableBalance(totalAvailable);
        setGroupStats(groupStatsTemp);
        setFriendBalances(friendStatsTemp);
    };

    const handleGroupCreated = (newGroup) => {
        setGroups([newGroup, ...groups]);
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin text-gray-400" /></div>;
    }

    return (
        <div className="min-h-screen bg-gray-50/50 pb-20">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-20">
                <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
                    <div className="font-bold text-xl tracking-tight flex items-center gap-2">
                        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white">S</div>
                        SplitMint
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="hidden md:flex items-center gap-3 mr-2">
                            <span className="text-sm font-medium text-gray-700">{user?.name}</span>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full hover:bg-gray-100 text-gray-500"
                            onClick={() => setShowProfileModal(true)}
                        >
                            <Settings size={20} />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full hover:bg-gray-100 text-gray-500 hover:text-red-500"
                            onClick={logout}
                        >
                            <LogOut size={20} />
                        </Button>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-10">

                {/* Welcome & Stats */}
                <section className="space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                        <div>
                            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{getGreeting()}, {user?.name?.split(' ')[0]}!</h1>
                            <p className="text-gray-500 font-medium">Here&#39;s an overview of your finances.</p>
                        </div>
                        <Button onClick={() => setShowCreateModal(true)} className="bg-black text-white hover:bg-gray-800 shadow-lg shadow-gray-200 transition-all hover:-translate-y-0.5">
                            <Plus className="mr-2 h-4 w-4" /> New Group
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Available Balance Card (Renamed from Net Balance) */}
                        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-white shadow-xl shadow-gray-200 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-32 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none group-hover:bg-white/10 transition-colors"></div>
                            <div className="relative z-10 flex flex-col justify-between h-full">
                                <div>
                                    <div className="flex items-center gap-2 text-gray-400 mb-1 text-sm font-medium uppercase tracking-wider">
                                        <Wallet size={16} /> Available Balance
                                    </div>
                                    <div className="text-4xl font-bold tracking-tight">
                                        ₹{availableBalance.toFixed(2)}
                                    </div>
                                </div>
                                <div className="mt-6 text-xs font-medium text-gray-400 bg-white/10 px-3 py-1 rounded-full w-fit">
                                    Total remaining across all groups
                                </div>
                            </div>
                        </div>

                        {/* To Receive Card */}
                        <Card className="border-0 shadow-lg shadow-emerald-50 bg-white relative overflow-hidden hover:shadow-xl transition-shadow">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-full -mr-8 -mt-8"></div>
                            <CardContent className="p-6 relative z-10">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                                        <TrendingUp size={20} />
                                    </div>
                                    <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">To Receive</span>
                                </div>
                                <p className="text-3xl font-bold text-gray-900">₹{toReceive.toFixed(2)}</p>
                                <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center">
                                    <ArrowUpRight size={12} className="mr-1" /> You are owed in {Object.values(groupStats).filter(s => s.paid > s.spent).length} groups
                                </p>
                            </CardContent>
                        </Card>

                        {/* To Pay Card */}
                        <Card className="border-0 shadow-lg shadow-red-50 bg-white relative overflow-hidden hover:shadow-xl transition-shadow">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-red-50 rounded-full -mr-8 -mt-8"></div>
                            <CardContent className="p-6 relative z-10">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                                        <TrendingDown size={20} />
                                    </div>
                                    <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">To Pay</span>
                                </div>
                                <p className="text-3xl font-bold text-gray-900">₹{toPay.toFixed(2)}</p>
                                <p className="text-xs text-red-500 font-medium mt-1 flex items-center">
                                    <ArrowDownLeft size={12} className="mr-1" /> You owe in {Object.values(groupStats).filter(s => s.spent > s.paid).length} groups
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                <div className="grid lg:grid-cols-3 gap-8 items-start">
                    {/* Groups List */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold text-gray-900">Your Groups</h2>
                            <Button variant="link" className="text-gray-500">View All</Button>
                        </div>
                        <GroupList groups={groups} stats={groupStats} />
                    </div>

                    {/* Right Column: Friend Balances & Recent Activity */}
                    <div className="space-y-6">

                        {/* Minimal Settlement Suggestions (Friend Balances) */}
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                            <div className="p-4 border-b border-gray-50 bg-gray-50/50 flex justify-between items-center">
                                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                    <CheckCircle2 size={18} className="text-indigo-500" /> Suggested Settlements
                                </h2>
                            </div>
                            <div className="divide-y divide-gray-50 max-h-[400px] overflow-y-auto">
                                {Object.keys(friendBalances).length === 0 ? (
                                    <div className="p-8 text-center text-gray-400 text-sm">All settled up!</div>
                                ) : (
                                    Object.entries(friendBalances)
                                        .filter(([, amount]) => Math.abs(amount) > 1) // Only show > 1
                                        .sort(([, a], [, b]) => Math.abs(b) - Math.abs(a))
                                        .map(([name, amount]) => (
                                            <div key={name} className="p-4 hover:bg-gray-50 transition-colors">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                                                            {name.charAt(0)}
                                                        </div>
                                                        <span className="font-medium text-gray-900 text-sm">{name}</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className={cn("text-sm font-bold block", amount > 0 ? "text-emerald-600" : "text-red-500")}>
                                                            {amount > 0 ? "owes you" : "you owe"}
                                                        </span>
                                                        <span className={cn("text-xs font-semibold", amount > 0 ? "text-emerald-600" : "text-red-500")}>
                                                            ₹{Math.abs(amount).toFixed(0)}
                                                        </span>
                                                    </div>
                                                </div>
                                                {/* Action Button */}
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full text-xs h-8 border-gray-200"
                                                >
                                                    {amount > 0 ? "Remind" : "Settle Up"}
                                                </Button>
                                            </div>
                                        ))
                                )}
                            </div>
                        </div>

                        {/* Recent Activity */}
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-2">
                                {recentExpenses.length === 0 ? (
                                    <div className="p-8 text-center text-gray-400 text-sm">No recent activity</div>
                                ) : (
                                    recentExpenses.map(exp => (
                                        <div key={exp._id} className="p-4 flex items-center justify-between hover:bg-gray-50 rounded-xl transition-colors group">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 text-xs font-bold uppercase border border-white shadow-sm">
                                                    {exp.groupName?.charAt(0) || 'G'}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">{exp.description}</p>
                                                    <p className="text-xs text-gray-500">{exp.groupName}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={cn("text-sm font-bold", exp.isPayer ? "text-emerald-600" : "text-gray-900")}>
                                                    {exp.isPayer ? `+₹${(exp.amount - exp.myShare).toFixed(0)}` : `-₹${exp.myShare.toFixed(0)}`}
                                                </p>
                                                <p className="text-[10px] text-gray-400 uppercase font-medium">{new Date(exp.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {showCreateModal && (
                    <CreateGroupModal
                        onClose={() => setShowCreateModal(false)}
                        onGroupCreated={handleGroupCreated}
                    />
                )}

                {showProfileModal && (
                    <EditProfileModal onClose={() => setShowProfileModal(false)} />
                )}
            </main>
        </div>
    );
}
