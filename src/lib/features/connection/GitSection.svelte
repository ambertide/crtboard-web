<script lang="ts">
  import GitSelector from './GitSelector.svelte';

  interface Props {
    firstRepo: string
    secondRepo: string
  }

  let { firstRepo = $bindable(''), secondRepo = $bindable('') }: Props = $props();

</script>

<section class="flex flex-col gap-1">
  <h2>Git Repositories</h2>
  <p>Repositories to be tracked on the CRTBOARD,  these repositories will also be tracked for review requests, merges and PRs</p>
  <GitSelector bind:selected={firstRepo} />
  <GitSelector bind:selected={secondRepo} />
</section>
