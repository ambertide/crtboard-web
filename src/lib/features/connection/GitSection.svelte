<script lang="ts">
  import GitSelector from './GitSelector.svelte';

  interface Props {
    firstRepo: string
    secondRepo: string
  }

  let { firstRepo = $bindable(''), secondRepo = $bindable('') }: Props = $props();

</script>

<section>
  <h2 class="text-heading-sm">Git Repositories</h2>
  <p class="mb-2 text-body-sm">Repositories to be tracked on the CRTBOARD,  these repositories will also be tracked for review requests, merges and PRs</p>
  <div class="flex flex-col gap-1">
    <GitSelector bind:selected={firstRepo} />
    <GitSelector bind:selected={secondRepo} />
  </div>
</section>
