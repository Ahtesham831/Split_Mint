import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Users } from 'lucide-react';
import { cn } from '../lib/utils';

export default function GroupList({ groups, stats = {} }) {
    if (!groups.length) {
        return (
            <div className="text-center p-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                <p className="text-gray-500">You haven't joined any groups yet.</p>
            </div>
        );
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {groups.map(group => {
                const groupStat = stats[group._id] || { spent: 0, remaining: 0 };
                return (
                    <Link key={group._id} to={`/groups/${group._id}`} className="block group-card">
                        <Card className="hover:shadow-lg transition-shadow duration-200">
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                                        {group.name}
                                    </h3>
                                </div>

                                <div className="mb-4 space-y-1">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Spent</span>
                                        <span className="font-medium text-gray-900">₹{groupStat.spent.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Remaining</span>
                                        <span className={cn("font-medium", groupStat.remaining < 0 ? "text-red-500" : "text-emerald-600")}>
                                            ₹{groupStat.remaining.toFixed(2)}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center text-gray-500 text-sm mb-4">
                                    <Users size={16} className="mr-2" />
                                    <span>{group.members.length} participants</span>
                                </div>

                                <div className="flex -space-x-2 overflow-hidden">
                                    {group.members.slice(0, 4).map((member, i) => (
                                        <div key={i} className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-gray-100 flex items-center justify-center text-xs font-medium text-gray-600" title={member.name}>
                                            {member.avatar ? (
                                                <img src={member.avatar} alt={member.name} className="h-full w-full rounded-full object-cover" onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerText = member.name.charAt(0) }} />
                                            ) : member.name.charAt(0)}
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </Link>
                );
            })}
        </div>
    );
}
