<script setup lang="ts">
const { statuses, getStatuses } = useStatuses();
const { hasPermission } = usePermissions();
const ticket = useTicketsStore();

await Promise.all([
  getStatuses(),
  hasPermission("problems") && ticket.tickets.length === 0
    ? ticket.getTickets()
    : Promise.resolve(),
]);

const ticketCountByStatus = computed(() => {
  const counts: Record<string, number> = {};
  for (const tk of ticket.tickets) {
    const status = statuses.value.find((s) => s.id === tk.status?.id);
    if (status) {
      counts[status.id] = (counts[status.id] || 0) + 1;
    }
  }
  return counts;
});

const maxCount = computed(() =>
  Math.max(1, ...Object.values(ticketCountByStatus.value)),
);

const getStatusPercent = (statusId: string) => {
  const count = ticketCountByStatus.value[statusId] || 0;
  return `${Math.min(100, (count / maxCount.value) * 100)}%`;
};
</script>

<template>
  <UICard class="min-h-67 w-1/2" title="Статистика по статусам">
    <div class="flex flex-col gap-4">
      <div
        v-for="st in statuses"
        :key="st.id"
        class="text-sm flex justify-between p-4 border border-border rounded-lg"
      >
        <div class="flex items-center justify-items-center gap-4 w-full">
          <span class="uppercase text-gray w-38 truncate">{{ st.name }}</span>
          <div class="w-full rounded-full h-2 bg-secondary overflow-hidden">
            <div
              class="h-full bg-gray rounded-full transition-all duration-300"
              :style="{ width: getStatusPercent(st.id) }"
            />
          </div>
          <span>{{ ticketCountByStatus[st.id] || 0 }}</span>
        </div>
      </div>
    </div>
  </UICard>
</template>
