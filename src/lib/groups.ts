import type { User, StudyGroup, GroupMember } from "@prisma/client";

export type GroupWithRelations = StudyGroup & {
  creator: User;
  members: (GroupMember & { user: User })[];
};

export function serializeGroup(group: GroupWithRelations) {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    subject: group.subject,
    days: group.days,
    time: group.time,
    location: group.location,
    creator: {
      id: group.creator.id,
      username: group.creator.username,
      schoolName: group.creator.schoolName,
    },
    members: group.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      groupId: m.groupId,
      username: m.user.username,
      firstName: (m.user as any).firstName ?? null,
    })),
  };
}
