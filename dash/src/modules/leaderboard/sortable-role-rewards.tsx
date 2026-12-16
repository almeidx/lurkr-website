import type { RoleReward } from "@/modules/leaderboard/api-types.ts";
import { RoleRewardDisplay } from "@/modules/leaderboard/role-reward.tsx";
import { SortableSection } from "@/modules/leaderboard/sortable-section.tsx";

export function SortableRoleRewards({ roleRewards }: SortableRoleRewardsProps) {
	return (
		<SortableSection
			data={roleRewards}
			keyExtractor={(roleReward) => roleReward.id}
			renderItem={(roleReward) => <RoleRewardDisplay {...roleReward} />}
			sortBy={(roleReward) => roleReward.level}
			title="Role Rewards"
		/>
	);
}

interface SortableRoleRewardsProps {
	roleRewards: RoleReward[];
}
