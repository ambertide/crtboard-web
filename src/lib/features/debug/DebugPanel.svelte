<script lang="ts">
    import type { Repo } from '#lib/classes/api/DashboardData.ts';
    import type { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
    import Input from '#lib/components/Input.svelte';

  interface Props {
    serviceLocator: ServiceLocator
  }

  const { serviceLocator }: Props = $props();
  const debugValues = $state(serviceLocator.service('server').data);

 $effect(() => {
   const repo = debugValues.git!.repos[0] as Repo;
   serviceLocator.service('server').update({
     type: 'git/switch',
     data: {
       name: repo.name,
       branch: repo.branch,
     },
   });
 });
</script>
<section>
  <h1>Debug Settings</h1>
  <Input bind:value={debugValues.git!.repos[0]!.branch} placeholder="Branch" label="Branch" id="branch-0"/>
</section>
