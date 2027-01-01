<script lang="ts">
    import type { Repo } from '#lib/classes/api/DashboardData.ts';
    import type { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
    import Input from '#lib/components/Input.svelte';

  interface Props {
    serviceLocator: ServiceLocator
  }

  const { serviceLocator }: Props = $props();
  const debugValues = $state(serviceLocator.service('server').data);

</script>
<section>
  <h1>Debug Settings</h1>
</section>
