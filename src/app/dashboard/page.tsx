// src/app/dashboard/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
    FaCalculator,
    FaFlask,
    FaCode,
    FaBookOpen,
    FaPlus,
    FaClock,
    FaStar,
    FaComments,
} from "react-icons/fa";
import { FiX } from "react-icons/fi";
import { useRouter } from "next/navigation";

type UserLevel = "highschool" | "college";

type ApiUser = {
    id: string;
    username: string;
    level: string;
    schoolName: string | null;
    firstName?: string | null;
};

type ApiMember = {
    id: string;
    userId: string;
    groupId: string;
    username?: string | null;
    firstName?: string | null;
};

type ApiGroup = {
    id: string;
    name: string;
    description: string | null;
    subject: string;
    days: string | null;
    time: string | null;
    location: string | null;
    creator: {
        id: string;
        username: string;
        schoolName: string | null;
    };
    members: ApiMember[];
};

type GroupIconType = "math" | "science" | "cs" | "general";

type GroupCard = {
    id: string;
    course: string;
    label: string;
    members: number;
    icon: GroupIconType;
    schedule: string;
    hostName: string;
    isCreator: boolean;
    isJoined: boolean;
    days: string | null;
    time: string | null;
    location: string | null;
};

type SubjectChoice = "math" | "science" | "cs" | "general" | "other";

type UpcomingMeeting = {
    groupId: string;
    groupName: string;
    hostName: string;
    location: string | null;
    weekdayIndex: number;
    weekdayLabel: string;
    startTimeMinutes: number;
    endTimeMinutes: number | null;
};

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FULL_DAY_NAMES = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
];

function GroupIcon({ type }: { type: GroupIconType | SubjectChoice }) {
    const base = "text-orange-500 dark:text-orange-300";
    switch (type) {
        case "math":
            return <FaCalculator className={base} />;
        case "science":
            return <FaFlask className={base} />;
        case "cs":
            return <FaCode className={base} />;
        default:
            return <FaBookOpen className={base} />;
    }
}

function toMinutes(time: string): number | null {
    const parts = time.split(":");
    if (parts.length !== 2) return null;
    const hours = Number(parts[0]);
    const mins = Number(parts[1]);
    if (Number.isNaN(hours) || Number.isNaN(mins)) return null;
    return hours * 60 + mins;
}

function parseTimeRange(
    rawTime: string | null
): { start: number | null; end: number | null } {
    if (!rawTime) return { start: null, end: null };
    const trimmed = rawTime.trim();
    if (!trimmed) return { start: null, end: null };

    const [startStr, endStr] = trimmed.split("-");
    const start = startStr ? toMinutes(startStr) : null;
    const end = endStr ? toMinutes(endStr) : null;

    return { start, end };
}

function formatTime(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const suffix = h >= 12 ? "PM" : "AM";
    const hour12 = ((h + 11) % 12) + 1;
    const mm = m.toString().padStart(2, "0");
    return `${hour12}:${mm} ${suffix}`;
}

function formatTimeRangeString(
    startMinutes: number,
    endMinutes: number | null
): string {
    if (endMinutes != null && endMinutes !== startMinutes) {
        return `${formatTime(startMinutes)}–${formatTime(endMinutes)}`;
    }
    return formatTime(startMinutes);
}

function buildScheduleString(
    daysArr: string[],
    timeString: string,
    location: string | null
): { schedule: string; days: string | null; time: string | null } {
    const daysStr = daysArr.length ? daysArr.join(",") : "";
    const parts: string[] = [];
    if (daysStr) parts.push(daysStr);
    if (timeString) parts.push(timeString);
    if (location && location.trim()) parts.push(location.trim());

    return {
        schedule:
            parts.length > 0
                ? parts.join(" · ")
                : "Schedule not set yet by the host.",
        days: daysStr || null,
        time: timeString || null,
    };
}

export default function DashboardPage() {
    const router = useRouter();

    const [userLevel, setUserLevel] = useState<UserLevel>("college");
    const [userName, setUserName] = useState<string>("Student");
    const [userFirstName, setUserFirstName] = useState<string>("Student");
    const [collegeName, setCollegeName] = useState<string | null>(null);
    const [apiUser, setApiUser] = useState<ApiUser | null>(null);

    const [allGroups, setAllGroups] = useState<GroupCard[]>([]);
    const [joinedGroups, setJoinedGroups] = useState<GroupCard[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loadingGroups, setLoadingGroups] = useState(true);

    const [groupMembers, setGroupMembers] = useState<
        Record<string, ApiMember[]>
    >({});
    const [selectedGroupMembers, setSelectedGroupMembers] = useState<ApiMember[]>(
        []
    );

    const [selectedGroup, setSelectedGroup] = useState<GroupCard | null>(null);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [meetingDays, setMeetingDays] = useState<string[]>([]);
    const [meetingStart, setMeetingStart] = useState("");
    const [meetingEnd, setMeetingEnd] = useState("");
    const [meetingLocation, setMeetingLocation] = useState("");
    const [subject, setSubject] = useState<SubjectChoice>("general");
    const [customSubject, setCustomSubject] = useState("");

    const [editDesc, setEditDesc] = useState("");
    const [editDays, setEditDays] = useState<string[]>([]);
    const [editStart, setEditStart] = useState("");
    const [editEnd, setEditEnd] = useState("");
    const [editLocation, setEditLocation] = useState("");
    const [editSaving, setEditSaving] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [memberChangingId, setMemberChangingId] = useState<string | null>(null);

    useEffect(() => {
        const storedLevel = localStorage.getItem("userLevel") as UserLevel | null;
        const storedName = localStorage.getItem("userName");
        const storedCollege = localStorage.getItem("collegeName");
        const storedFirstName = localStorage.getItem("firstName");

        if (storedLevel === "highschool" || storedLevel === "college") {
            setUserLevel(storedLevel);
        }
        if (storedName && storedName.trim()) {
            setUserName(storedName);
        }
        if (storedCollege && storedCollege.trim()) {
            setCollegeName(storedCollege);
        }
        if (storedFirstName && storedFirstName.trim()) {
            setUserFirstName(storedFirstName);
        } else if (storedName && storedName.trim()) {
            setUserFirstName(storedName);
        }

        async function loadGroups() {
            try {
                const params = new URLSearchParams();
                if (storedName) params.set("username", storedName);
                if (storedLevel) params.set("userLevel", storedLevel);
                if (storedCollege) params.set("schoolName", storedCollege);

                const res = await fetch(`/api/groups?${params.toString()}`, {
                    cache: "no-store",
                });

                if (!res.ok) {
                    const text = await res.text().catch(() => "");
                    console.error(
                        "Failed to load groups. Status:",
                        res.status,
                        "Body:",
                        text
                    );
                    return;
                }

                const data = await res.json();
                const apiUserData = data.user as ApiUser | null;
                const joinedRaw = (data.joinedGroups as ApiGroup[]) ?? [];
                const allRaw = (data.allGroups as ApiGroup[]) ?? [];

                if (apiUserData) {
                    setApiUser(apiUserData);
                    if (apiUserData.firstName && apiUserData.firstName.trim()) {
                        setUserFirstName(apiUserData.firstName);
                    } else if (storedFirstName && storedFirstName.trim()) {
                        setUserFirstName(storedFirstName);
                    } else if (storedName && storedName.trim()) {
                        setUserFirstName(storedName);
                    }
                }

                const joinedIds = new Set(joinedRaw.map((g) => g.id));

                const mapGroup = (g: ApiGroup): GroupCard => {
                    const subjectLower = (g.subject || "").toLowerCase();
                    let icon: GroupIconType = "general";

                    if (
                        subjectLower.includes("calc") ||
                        subjectLower.includes("math") ||
                        subjectLower.includes("algebra")
                    ) {
                        icon = "math";
                    } else if (
                        subjectLower.includes("phys") ||
                        subjectLower.includes("chem") ||
                        subjectLower.includes("bio")
                    ) {
                        icon = "science";
                    } else if (
                        subjectLower.includes("cs") ||
                        subjectLower.includes("comp") ||
                        subjectLower.includes("prog")
                    ) {
                        icon = "cs";
                    }

                    const scheduleParts: string[] = [];
                    if (g.days) scheduleParts.push(g.days);
                    if (g.time) scheduleParts.push(g.time);
                    if (g.location) scheduleParts.push(g.location);

                    return {
                        id: g.id,
                        course: g.name,
                        label:
                            g.description ||
                            "General study & review sessions aligned with the course.",
                        members: g.members?.length ?? 0,
                        icon,
                        schedule:
                            scheduleParts.join(" · ") || "Schedule not set yet by the host.",
                        hostName: g.creator?.username ?? "Unknown host",
                        isCreator:
                            !!g.creator &&
                            (g.creator.username === storedName ||
                                (!!apiUserData && g.creator.id === apiUserData.id)),
                        isJoined: joinedIds.has(g.id),
                        days: g.days,
                        time: g.time,
                        location: g.location,
                    };
                };

                const joinedCards = joinedRaw.map(mapGroup);
                const allCards = allRaw.map(mapGroup);

                const membersMap: Record<string, ApiMember[]> = {};
                allRaw.forEach((g) => {
                    membersMap[g.id] = g.members ?? [];
                });

                setJoinedGroups(joinedCards);
                setAllGroups(allCards);
                setGroupMembers(membersMap);
            } catch (err) {
                console.error("Failed to load groups:", err);
            } finally {
                setLoadingGroups(false);
            }
        }

        loadGroups();
    }, []);

    // when a group is selected, always load member list,
    // and if creator, also hydrate edit fields
    useEffect(() => {
        if (!selectedGroup) return;

        setSelectedGroupMembers(groupMembers[selectedGroup.id] || []);

        if (!selectedGroup.isCreator) return;

        setEditDesc(selectedGroup.label || "");

        const daysStr = selectedGroup.days || "";
        const tokens = daysStr
            .split(",")
            .map((d) => d.trim())
            .filter(Boolean);
        setEditDays(tokens);

        const rawTime = selectedGroup.time || "";
        const [startStr, endStr] = rawTime.split("-");
        setEditStart(startStr || "");
        setEditEnd(endStr || "");
        setEditLocation(selectedGroup.location || "");
    }, [selectedGroup, groupMembers]);

    const subtitle =
        userLevel === "college"
            ? collegeName || apiUser?.schoolName || "College student"
            : "High school student";

    const subtitleSuffix =
        userLevel === "highschool" ? "High school student" : "College student";

    const trimmedSearch = searchQuery.trim();
    const displaySearch =
        trimmedSearch.length > 10
            ? trimmedSearch.slice(0, 10) + "…"
            : trimmedSearch;

    const suggestedGroups = useMemo(() => {
        if (!trimmedSearch) return allGroups;

        const q = trimmedSearch.toLowerCase();
        return allGroups.filter(
            (g) =>
                g.course.toLowerCase().includes(q) ||
                g.label.toLowerCase().includes(q)
        );
    }, [trimmedSearch, allGroups]);

    const upcomingByDay = useMemo(() => {
        const by: Record<number, UpcomingMeeting[]> = {};

        joinedGroups.forEach((group) => {
            const { start, end } = parseTimeRange(group.time);
            if (start == null) return;

            const daysStr = group.days;
            if (daysStr) {
                let startIdx = 0;
                const len = daysStr.length;

                while (startIdx < len) {
                    let endIdx = daysStr.indexOf(",", startIdx);
                    if (endIdx === -1) {
                        endIdx = len;
                    }

                    const token = daysStr.slice(startIdx, endIdx).trim();
                    if (token) {
                        const idx = DAY_LABELS.indexOf(token);
                        if (idx !== -1) {
                            const meeting: UpcomingMeeting = {
                                groupId: group.id,
                                groupName: group.course,
                                hostName: group.hostName,
                                location: group.location,
                                weekdayIndex: idx,
                                weekdayLabel: FULL_DAY_NAMES[idx],
                                startTimeMinutes: start,
                                endTimeMinutes: end,
                            };

                            if (!by[idx]) by[idx] = [];
                            by[idx].push(meeting);
                        }
                    }
                    startIdx = endIdx + 1;
                }
            }
        });

        Object.keys(by).forEach((key) => {
            const idx = Number(key);
            by[idx].sort((a, b) => a.startTimeMinutes - b.startTimeMinutes);
        });

        return by;
    }, [joinedGroups]);

    const hasUpcoming =
        Object.keys(upcomingByDay).length > 0 && joinedGroups.length > 0;

    function openGroupModal(group: GroupCard) {
        setIsCreateOpen(false);
        setSelectedGroup(group);
    }

    function closeGroupModal() {
        setSelectedGroup(null);
        setSelectedGroupMembers([]);
    }

    function toggleDay(day: string) {
        setMeetingDays((prev) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    }

    function toggleEditDay(day: string) {
        setEditDays((prev) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    }

    function openCreateModal(initialName?: string) {
        setSelectedGroup(null);
        setNewName(initialName || "");
        setNewDesc("");
        setMeetingDays([]);
        setMeetingStart("");
        setMeetingEnd("");
        setMeetingLocation("");
        setSubject("general");
        setCustomSubject("");
        setIsCreateOpen(true);
    }

    function closeCreateModal() {
        setIsCreateOpen(false);
    }

    async function handleCreateSubmit(e: React.FormEvent) {
        e.preventDefault();

        try {
            const timeString =
                meetingStart && meetingEnd
                    ? `${meetingStart}-${meetingEnd}`
                    : meetingStart || "";

            const payload = {
                name: newName,
                description: newDesc,
                days: meetingDays,
                time: timeString,
                location: meetingLocation,
                subject,
                customSubject,
                userLevel,
                username: userName,
                schoolName: collegeName,
            };

            const res = await fetch("/api/groups", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                console.error(
                    "Failed to create group. Status:",
                    res.status,
                    "Body:",
                    text
                );
                return;
            }

            const data = await res.json();
            const created = data.group as ApiGroup;

            const subjectLower = (created.subject || "").toLowerCase();
            let icon: GroupIconType = "general";
            if (
                subjectLower.includes("calc") ||
                subjectLower.includes("math") ||
                subjectLower.includes("algebra")
            ) {
                icon = "math";
            } else if (
                subjectLower.includes("phys") ||
                subjectLower.includes("chem") ||
                subjectLower.includes("bio")
            ) {
                icon = "science";
            } else if (
                subjectLower.includes("cs") ||
                subjectLower.includes("comp") ||
                subjectLower.includes("prog")
            ) {
                icon = "cs";
            }

            const scheduleParts: string[] = [];
            if (created.days) scheduleParts.push(created.days);
            if (created.time) scheduleParts.push(created.time);
            if (created.location) scheduleParts.push(created.location);

            const card: GroupCard = {
                id: created.id,
                course: created.name,
                label:
                    created.description ||
                    "General study & review sessions aligned with the course.",
                members: created.members?.length ?? 1,
                icon,
                schedule:
                    scheduleParts.join(" · ") || "Schedule not set yet by the host.",
                hostName: created.creator?.username ?? userName,
                isCreator: true,
                isJoined: true,
                days: created.days,
                time: created.time,
                location: created.location,
            };

            setJoinedGroups((prev) => [...prev, card]);
            setAllGroups((prev) => [...prev, card]);
            setGroupMembers((prev) => ({
                ...prev,
                [created.id]: created.members ?? [],
            }));

            setIsCreateOpen(false);
        } catch (err) {
            console.error("Error creating group:", err);
        }
    }

    async function handleJoinGroup(group: GroupCard) {
        try {
            const res = await fetch("/api/groups/join", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    groupId: group.id,
                    username: userName,
                    userLevel,
                    schoolName: collegeName,
                }),
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                console.error(
                    "Failed to join group. Status:",
                    res.status,
                    "Body:",
                    text
                );
                return;
            }

            const data = await res.json();
            const updated = data.group as ApiGroup | undefined;
            const membersCount = updated?.members?.length ?? group.members;

            const updatedDays = updated?.days ?? group.days;
            const updatedTime = updated?.time ?? group.time;
            const updatedLocation = updated?.location ?? group.location;

            if (updated) {
                setGroupMembers((prev) => ({
                    ...prev,
                    [updated.id]: updated.members ?? prev[updated.id] ?? [],
                }));
            }

            setJoinedGroups((prev) => {
                if (prev.some((g) => g.id === group.id)) return prev;
                return [
                    ...prev,
                    {
                        ...group,
                        isJoined: true,
                        members: membersCount,
                        days: updatedDays,
                        time: updatedTime,
                        location: updatedLocation,
                    },
                ];
            });

            setAllGroups((prev) =>
                prev.map((g) =>
                    g.id === group.id
                        ? {
                            ...g,
                            isJoined: true,
                            members: membersCount,
                            days: updatedDays,
                            time: updatedTime,
                            location: updatedLocation,
                        }
                        : g
                )
            );
            setSelectedGroup((prev) =>
                prev && prev.id === group.id
                    ? {
                        ...prev,
                        isJoined: true,
                        members: membersCount,
                        days: updatedDays,
                        time: updatedTime,
                        location: updatedLocation,
                    }
                    : prev
            );
        } catch (err) {
            console.error("Failed to join group:", err);
        }
    }

    async function handleLeaveGroup(group: GroupCard) {
        try {
            const res = await fetch("/api/groups/leave", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    groupId: group.id,
                    username: userName,
                }),
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                console.error(
                    "Failed to leave group. Status:",
                    res.status,
                    "Body:",
                    text
                );
                return;
            }

            const data = await res.json();
            const updated = data.group as ApiGroup | undefined;
            const membersCount = updated?.members?.length ?? group.members;

            const updatedDays = updated?.days ?? group.days;
            const updatedTime = updated?.time ?? group.time;
            const updatedLocation = updated?.location ?? group.location;

            if (updated) {
                setGroupMembers((prev) => ({
                    ...prev,
                    [updated.id]: updated.members ?? prev[updated.id] ?? [],
                }));
            }

            setJoinedGroups((prev) => prev.filter((g) => g.id !== group.id));

            setAllGroups((prev) =>
                prev.map((g) =>
                    g.id === group.id
                        ? {
                            ...g,
                            isJoined: false,
                            members: membersCount,
                            days: updatedDays,
                            time: updatedTime,
                            location: updatedLocation,
                        }
                        : g
                )
            );
            setSelectedGroup((prev) =>
                prev && prev.id === group.id
                    ? {
                        ...prev,
                        isJoined: false,
                        members: membersCount,
                        days: updatedDays,
                        time: updatedTime,
                        location: updatedLocation,
                    }
                    : prev
            );
        } catch (err) {
            console.error("Failed to leave group:", err);
        }
    }

    async function handleSaveEdit() {
        if (!selectedGroup) return;
        setEditSaving(true);

        try {
            const timeString =
                editStart && editEnd ? `${editStart}-${editEnd}` : editStart || "";

            const payload = {
                groupId: selectedGroup.id,
                description: editDesc,
                days: editDays,
                time: timeString,
                location: editLocation,
            };

            const res = await fetch("/api/groups/update", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                console.error(
                    "Failed to update group. Status:",
                    res.status,
                    "Body:",
                    text
                );
                return;
            }

            const { schedule, days, time } = buildScheduleString(
                editDays,
                timeString,
                editLocation
            );

            setAllGroups((prev) =>
                prev.map((g) =>
                    g.id === selectedGroup.id
                        ? {
                            ...g,
                            label: editDesc || g.label,
                            days,
                            time,
                            location: editLocation || null,
                            schedule,
                        }
                        : g
                )
            );
            setJoinedGroups((prev) =>
                prev.map((g) =>
                    g.id === selectedGroup.id
                        ? {
                            ...g,
                            label: editDesc || g.label,
                            days,
                            time,
                            location: editLocation || null,
                            schedule,
                        }
                        : g
                )
            );
            setSelectedGroup((prev) =>
                prev
                    ? {
                        ...prev,
                        label: editDesc || prev.label,
                        days,
                        time,
                        location: editLocation || null,
                        schedule,
                    }
                    : prev
            );
        } catch (err) {
            console.error("Error saving group edits:", err);
        } finally {
            setEditSaving(false);
        }
    }

    async function handleDeleteGroup() {
        if (!selectedGroup) return;

        console.log("🗑 delete clicked for group", selectedGroup.id);

        setDeleteLoading(true);
        try {
            const res = await fetch("/api/groups/delete", {
                method: "POST", // must match the POST handler in route.ts
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ groupId: selectedGroup.id }),
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                console.error(
                    "Failed to delete group. Status:",
                    res.status,
                    "Body:",
                    text
                );
                alert("Failed to delete group. Check console for details.");
                return;
            }

            console.log("✅ Group deleted on backend");

            const id = selectedGroup.id;

            // Remove from local state
            setAllGroups((prev) => prev.filter((g) => g.id !== id));
            setJoinedGroups((prev) => prev.filter((g) => g.id !== id));
            setGroupMembers((prev) => {
                const copy = { ...prev };
                delete copy[id];
                return copy;
            });

            closeGroupModal();
        } catch (err) {
            console.error("Error deleting group:", err);
            alert("Error deleting group. See console for details.");
        } finally {
            setDeleteLoading(false);
        }
    }


    async function handleRemoveMember(member: ApiMember) {
        if (!selectedGroup) return;
        setMemberChangingId(member.id);

        try {
            const res = await fetch("/api/groups/remove-member", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    groupId: selectedGroup.id,
                    memberId: member.id,
                }),
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                console.error(
                    "Failed to remove member. Status:",
                    res.status,
                    "Body:",
                    text
                );
                return;
            }

            setGroupMembers((prev) => {
                const current = prev[selectedGroup.id] || [];
                const updatedList = current.filter((m) => m.id !== member.id);
                return {
                    ...prev,
                    [selectedGroup.id]: updatedList,
                };
            });

            setSelectedGroupMembers((prev) =>
                prev.filter((m) => m.id !== member.id)
            );

            const newCount =
                (groupMembers[selectedGroup.id]?.length || 1) - 1 >= 0
                    ? (groupMembers[selectedGroup.id]?.length || 1) - 1
                    : 0;

            setAllGroups((prev) =>
                prev.map((g) =>
                    g.id === selectedGroup.id ? { ...g, members: newCount } : g
                )
            );
            setJoinedGroups((prev) =>
                prev.map((g) =>
                    g.id === selectedGroup.id ? { ...g, members: newCount } : g
                )
            );
            setSelectedGroup((prev) =>
                prev ? { ...prev, members: newCount } : prev
            );
        } catch (err) {
            console.error("Error removing member:", err);
        } finally {
            setMemberChangingId(null);
        }
    }

    return (
        <main className="min-h-[calc(100vh-4rem)] px-4 py-7 sm:py-9">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 md:flex-row items-stretch">
                {/* LEFT SIDEBAR – upcoming meetings */}
                <aside className="w-full md:w-96 flex flex-col rounded-2xl bg-white/85 dark:bg-slate-900/75 shadow-sm p-5">
                    <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
                        <FaClock className="text-orange-500" />
                        Upcoming meetings
                    </h2>

                    <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                        {!hasUpcoming && (
                            <>
                                <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                                    <p className="font-medium mb-1">No sessions yet</p>
                                    <p className="text-xs">
                                        Join a study group and their scheduled meetups will show up
                                        here.
                                    </p>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-2">
                                    Once you start joining groups, upcoming meetings will be
                                    organized by day.
                                </p>
                            </>
                        )}

                        {hasUpcoming &&
                            DAY_LABELS.map((short, idx) => {
                                const meetings = upcomingByDay[idx];
                                if (!meetings || meetings.length === 0) return null;

                                return (
                                    <div key={short} className="space-y-2">
                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            {FULL_DAY_NAMES[idx]}
                                        </p>
                                        {meetings.map((m) => (
                                            <div
                                                key={`${m.groupId}-${idx}-${m.startTimeMinutes}`}
                                                className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                                            >
                                                <p className="font-medium mb-1">{m.groupName}</p>
                                                <p className="text-xs">
                                                    {formatTimeRangeString(
                                                        m.startTimeMinutes,
                                                        m.endTimeMinutes
                                                    )}{" "}
                                                    ·{" "}
                                                    {m.location && m.location.trim()
                                                        ? m.location
                                                        : "Location TBD"}
                                                </p>
                                                <p className="text-[11px] text-slate-400 mt-1">
                                                    Host: {m.hostName}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                );
                            })}
                    </div>

                    <div className="flex-1" />
                </aside>

                {/* RIGHT COLUMN – main content */}
                <div className="flex-1 flex flex-col gap-4 md:max-w-3xl md:mx-auto min-h-[calc(100vh-8rem)]">
                    {/* 1. Welcome + current groups */}
                    <section className="rounded-2xl bg-white/85 dark:bg-slate-900/75 shadow-sm p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            {/* LEFT: Welcome Text */}
                            <div>
                                <h1 className="font-display text-2xl sm:text-3xl mb-1">
                                    Welcome back, {userFirstName}
                                </h1>
                                <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
                                    {subtitle} · {subtitleSuffix}
                                </p>
                            </div>

                            {/* RIGHT: Chat Button */}
                            <button
                                type="button"
                                onClick={() => router.push("/chat")}
                                className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-sm transition hover:border-orange-400 hover:text-orange-500 hover:shadow-md dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-orange-400 dark:hover:text-orange-300"
                                aria-label="Go to chats"
                            >
                                <FaComments
                                    size={18}
                                    className="transition-transform group-hover:scale-110"
                                />
                            </button>
                        </div>

                        <div className="flex items-center justify-between mb-2">
                            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                Your study groups
                            </h2>
                            <span className="text-[11px] text-slate-400">
                                Swipe sideways to see more
                            </span>
                        </div>

                        <div className="flex gap-3 overflow-x-auto pb-2">
                            {joinedGroups.map((group) => (
                                <button
                                    key={group.id}
                                    type="button"
                                    onClick={() => openGroupModal(group)}
                                    className="relative min-w-[210px] rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm dark:border-slate-800 dark:bg-slate-900 hover:border-orange-300 hover:shadow-md transition"
                                >
                                    {group.isCreator && (
                                        <FaStar
                                            className="absolute right-2 top-2 text-orange-400"
                                            size={14}
                                            title="You created this group"
                                        />
                                    )}
                                    <div className="mb-2 flex items-center gap-2">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 dark:bg-slate-800">
                                            <GroupIcon type={group.icon} />
                                        </div>
                                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                            {group.members} members
                                        </p>
                                    </div>
                                    <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                                        {group.course}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {group.label}
                                    </p>
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => openCreateModal()}
                                className="min-w-[210px] rounded-xl border-2 border-dashed border-slate-300 p-3.5 text-left text-slate-500 hover:border-orange-400 hover:text-orange-500 dark:border-slate-700 dark:text-slate-400 dark:hover:border-orange-400 dark:hover:text-orange-300 transition"
                            >
                                <div className="mb-2 flex items-center gap-2">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-500 dark:bg-slate-800 dark:text-orange-300">
                                        <FaPlus size={15} />
                                    </div>
                                    <p className="text-[11px] font-medium">Create a group</p>
                                </div>
                                <p className="text-xs">
                                    Start a new study group for any course you&apos;re taking.
                                </p>
                            </button>
                        </div>
                    </section>

                    {/* 2. Find a group */}
                    <section className="rounded-2xl bg-white/85 dark:bg-slate-900/75 shadow-sm p-5">
                        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
                            Find a group
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-3">
                            Type a course name or code to discover existing groups or start a
                            new one.
                        </p>
                        <input
                            type="text"
                            placeholder="e.g. CS 225, AP Calculus, MATH 241..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                        />
                    </section>

                    {/* 3. Suggested groups */}
                    <section className="flex-1 rounded-2xl bg-white/85 dark:bg-slate-900/75 shadow-sm p-5 flex flex-col">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {trimmedSearch
                                    ? `Here's what I found on "${displaySearch}"`
                                    : "Suggested groups for you"}
                            </h2>

                            {trimmedSearch && (
                                <span className="text-[11px] text-slate-400">
                                    Showing results based on your search
                                </span>
                            )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            {/* create-group card */}
                            <button
                                type="button"
                                onClick={() => openCreateModal(trimmedSearch)}
                                className="rounded-xl border-2 border-dashed border-slate-300 p-3.5 text-left text-slate-500 hover:border-orange-400 hover:text-orange-500 dark:border-slate-700 dark:text-slate-400 dark:hover:border-orange-400 dark:hover:text-orange-300 transition"
                            >
                                <div className="mb-2 flex items-center gap-2">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-500 dark:bg-slate-800 dark:text-orange-300">
                                        <FaPlus size={15} />
                                    </div>
                                    <p className="text-[11px] font-medium">
                                        {trimmedSearch
                                            ? `Create a new group for "${trimmedSearch}"`
                                            : "Create a new study group"}
                                    </p>
                                </div>
                                <p className="text-xs">
                                    Set up a group and invite classmates who are taking the same
                                    course.
                                </p>
                            </button>

                            {suggestedGroups.map((group) => (
                                <button
                                    key={`suggested-${group.id}`}
                                    type="button"
                                    onClick={() => openGroupModal(group)}
                                    className="relative rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm dark:border-slate-800 dark:bg-slate-900 hover:border-orange-300 hover:shadow-md transition"
                                >
                                    {group.isCreator && (
                                        <FaStar
                                            className="absolute right-2 top-2 text-orange-400"
                                            size={14}
                                            title="You created this group"
                                        />
                                    )}
                                    <div className="mb-2 flex items-center gap-2">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 dark:bg-slate-800">
                                            <GroupIcon type={group.icon} />
                                        </div>
                                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                            {group.members} members
                                        </p>
                                    </div>
                                    <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                                        {group.course}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {group.label}
                                    </p>
                                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                                        {group.schedule}
                                    </p>
                                </button>
                            ))}

                            {suggestedGroups.length === 0 && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 col-span-2">
                                    No existing groups match that search yet. You can still create
                                    your own using the card above.
                                </p>
                            )}
                        </div>

                        <div className="flex-1" />
                    </section>
                </div>
            </div>

            {/* GROUP DETAILS MODAL */}
            {selectedGroup && (
                <div
                    className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 sm:px-0"
                    onClick={closeGroupModal}
                >
                    <div
                        className="relative w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800/70 transform transition-all"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={closeGroupModal}
                            className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                            aria-label="Close"
                        >
                            <FiX size={18} />
                        </button>

                        {/* Header */}
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 dark:bg-slate-800">
                                    <GroupIcon type={selectedGroup.icon} />
                                </div>
                                <div>
                                    <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                                        {selectedGroup.members} members
                                    </p>
                                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                                        {selectedGroup.course}
                                    </h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Host:{" "}
                                        <span className="font-medium text-slate-700 dark:text-slate-200">
                                            {selectedGroup.hostName}
                                        </span>
                                    </p>
                                </div>
                            </div>

                            {/* Right side: chat icon + creator star */}
                            <div className="flex items-center gap-2">
                                {(selectedGroup.isJoined || selectedGroup.isCreator) && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.push(`/chat?groupId=${selectedGroup.id}`)
                                        }
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:border-orange-400 hover:text-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                                        aria-label="Open group chat"
                                        title="Open group chat"
                                    >
                                        <FaComments size={14} />
                                    </button>
                                )}
                                {selectedGroup.isCreator && (
                                    <FaStar
                                        className="text-orange-400"
                                        size={18}
                                        title="You created this group"
                                    />
                                )}
                            </div>
                        </div>

                        {/* Creator view: editable form + members */}
                        {selectedGroup.isCreator ? (
                            <div className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)]">
                                {/* Left: editable info */}
                                <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            Description
                                        </label>
                                        <textarea
                                            value={editDesc}
                                            onChange={(e) => setEditDesc(e.target.value)}
                                            rows={3}
                                            placeholder="Short description of what this group focuses on (exams, projects, problem sets, etc.)"
                                            className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                        />
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-[2fr,2fr]">
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                Days of the week
                                            </label>
                                            <div className="flex flex-wrap gap-2">
                                                {DAY_LABELS.map((day) => {
                                                    const active = editDays.includes(day);
                                                    return (
                                                        <button
                                                            key={day}
                                                            type="button"
                                                            onClick={() => toggleEditDay(day)}
                                                            className={`rounded-full border px-3 py-1 text-xs ${active
                                                                ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-200"
                                                                : "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-300"
                                                                }`}
                                                        >
                                                            {day}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                Time range
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <span className="block text-[11px] text-slate-400 mb-0.5">
                                                        Start
                                                    </span>
                                                    <input
                                                        type="time"
                                                        value={editStart}
                                                        onChange={(e) => setEditStart(e.target.value)}
                                                        className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                                    />
                                                </div>
                                                <div>
                                                    <span className="block text-[11px] text-slate-400 mb-0.5">
                                                        End
                                                    </span>
                                                    <input
                                                        type="time"
                                                        value={editEnd}
                                                        onChange={(e) => setEditEnd(e.target.value)}
                                                        className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            How you&apos;ll meet
                                        </label>
                                        <input
                                            type="text"
                                            value={editLocation}
                                            onChange={(e) => setEditLocation(e.target.value)}
                                            placeholder="e.g. Discord, Zoom, or 'Campus library – 2nd floor coffee shop'"
                                            className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mt-2">
                                        <button
                                            onClick={handleSaveEdit}
                                            disabled={editSaving}
                                            className="inline-flex w-full sm:w-auto items-center justify-center rounded-md bg-orange-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 disabled:cursor-not-allowed disabled:bg-orange-300"
                                        >
                                            {editSaving ? "Saving..." : "Save changes"}
                                        </button>
                                        <button
                                            onClick={handleDeleteGroup}
                                            disabled={deleteLoading}
                                            className="inline-flex w-full sm:w-auto items-center justify-center rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 shadow-sm transition hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300 dark:border-red-700/50 dark:bg-red-900/30 dark:text-red-200"
                                        >
                                            {deleteLoading ? "Deleting..." : "Delete group"}
                                        </button>


                                    </div>
                                </div>

                                {/* Right: members list (host) */}
                                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60 text-sm">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                                        Members
                                    </p>
                                    {selectedGroupMembers.length === 0 ? (
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            No members yet besides you.
                                        </p>
                                    ) : (
                                        <ul className="space-y-2 max-h-64 overflow-y-auto">
                                            {selectedGroupMembers.map((m) => {
                                                const label = m.username || m.userId;
                                                const isSelf = m.userId === apiUser?.id;
                                                return (
                                                    <li
                                                        key={m.id}
                                                        className="flex items-center justify-between gap-2 rounded-md bg-white/80 px-2 py-1.5 text-xs dark:bg-slate-950/60"
                                                    >
                                                        <span className="truncate">
                                                            {label}
                                                            {isSelf && " (you)"}
                                                        </span>
                                                        {!isSelf && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveMember(m)}
                                                                disabled={memberChangingId === m.id}
                                                                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 text-slate-500 text-sm hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                                            >
                                                                {memberChangingId === m.id ? "…" : "−"}
                                                            </button>
                                                        )}
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                    <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                                        You can remove members if they&apos;re no longer in the
                                        class or using the group.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            // Non-creator view: read-only info + members sidebar
                            <div className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)]">
                                {/* Left: description + schedule + join/leave */}
                                <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
                                    <div>
                                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                                            {selectedGroup.label}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                                            {selectedGroup.schedule}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            This group focuses on students currently taking this
                                            course and keeps sessions aligned with upcoming quizzes,
                                            projects, and major exams. You can use it to share notes,
                                            plan meetups, and keep each other accountable.
                                        </p>
                                    </div>

                                    <div className="mt-1 flex flex-col gap-2">
                                        {selectedGroup.isJoined ? (
                                            <button
                                                onClick={() => handleLeaveGroup(selectedGroup)}
                                                className="inline-flex w-full items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                                            >
                                                Leave this group
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => handleJoinGroup(selectedGroup)}
                                                className="inline-flex w-full items-center justify-center rounded-md bg-orange-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400"
                                            >
                                                Join this group
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Right: members list (read-only for members) */}
                                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60 text-sm">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                                        Members
                                    </p>
                                    {selectedGroupMembers.length === 0 ? (
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            No other members have joined yet.
                                        </p>
                                    ) : (
                                        <ul className="space-y-2 max-h-64 overflow-y-auto">
                                            {selectedGroupMembers.map((m) => {
                                                const label = m.username || m.userId;
                                                const isSelf =
                                                    m.username === userName || m.userId === apiUser?.id;

                                                return (
                                                    <li
                                                        key={m.id}
                                                        className="flex items-center justify-between gap-2 rounded-md bg-white/80 px-2 py-1.5 text-xs dark:bg-slate-950/60"
                                                    >
                                                        <span className="truncate">
                                                            {label}
                                                            {isSelf && " (you)"}
                                                        </span>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                    <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                                        Everyone in this list can see the group details and meeting
                                        info.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* CREATE GROUP MODAL */}
            {isCreateOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 sm:px-0"
                    onClick={closeCreateModal}
                >
                    <div
                        className="relative w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800/70 transform transition-all"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={closeCreateModal}
                            className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                            aria-label="Close"
                        >
                            <FiX size={18} />
                        </button>

                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 dark:bg-slate-800">
                                <GroupIcon type={subject} />
                            </div>
                            <div>
                                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                                    Create a new study group
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Set up the basics so classmates know what to expect.
                                </p>
                            </div>
                        </div>

                        <form
                            onSubmit={handleCreateSubmit}
                            className="space-y-4 text-sm text-slate-700 dark:text-slate-200"
                        >
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Class name
                                </label>
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder='e.g. "CS 225 – Data Structures"'
                                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Description
                                </label>
                                <textarea
                                    value={newDesc}
                                    onChange={(e) => setNewDesc(e.target.value)}
                                    placeholder="Short description of what this group focuses on (exams, projects, problem sets, etc.)"
                                    rows={3}
                                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                />
                            </div>

                            <div className="grid gap-3 sm:grid-cols-[2fr,2fr]">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Days of the week
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {DAY_LABELS.map((day) => {
                                            const active = meetingDays.includes(day);
                                            return (
                                                <button
                                                    key={day}
                                                    type="button"
                                                    onClick={() => toggleDay(day)}
                                                    className={`rounded-full border px-3 py-1 text-xs ${active
                                                        ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-200"
                                                        : "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-300"
                                                        }`}
                                                >
                                                    {day}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Time range
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <span className="block text-[11px] text-slate-400 mb-0.5">
                                                Start
                                            </span>
                                            <input
                                                type="time"
                                                value={meetingStart}
                                                onChange={(e) => setMeetingStart(e.target.value)}
                                                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                            />
                                        </div>
                                        <div>
                                            <span className="block text-[11px] text-slate-400 mb-0.5">
                                                End
                                            </span>
                                            <input
                                                type="time"
                                                value={meetingEnd}
                                                onChange={(e) => setMeetingEnd(e.target.value)}
                                                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    How you&apos;ll meet
                                </label>
                                <input
                                    type="text"
                                    value={meetingLocation}
                                    onChange={(e) => setMeetingLocation(e.target.value)}
                                    placeholder="e.g. Discord, Zoom, or 'Campus library – 2nd floor coffee shop'"
                                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Subject
                                </label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {(
                                        [
                                            ["math", "Math"],
                                            ["science", "Science"],
                                            ["cs", "Computer Science"],
                                            ["general", "General"],
                                            ["other", "Other"],
                                        ] as [SubjectChoice, string][]
                                    ).map(([value, label]) => {
                                        const active = subject === value;
                                        return (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() => setSubject(value)}
                                                className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${active
                                                    ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-200"
                                                    : "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-300"
                                                    }`}
                                            >
                                                <GroupIcon type={value} />
                                                <span>{label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {subject === "other" && (
                                    <input
                                        type="text"
                                        value={customSubject}
                                        onChange={(e) => setCustomSubject(e.target.value)}
                                        placeholder="Type the subject (e.g. Economics, Art History)"
                                        className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                    />
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={!newName.trim()}
                                className="mt-2 inline-flex w-full items-center justify-center rounded-md bg-orange-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 disabled:cursor-not-allowed disabled:bg-orange-300"
                            >
                                Create group
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
}
