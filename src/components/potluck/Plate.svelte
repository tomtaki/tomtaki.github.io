<script lang="ts">
  import type { SpotId } from '../../potluck/menu';

  // A place on the table: a dashed outline until someone claims it.
  let { kind, filled = false, claimable = false }: { kind: SpotId; filled?: boolean; claimable?: boolean } =
    $props();
</script>

<svg viewBox="0 0 120 120" aria-hidden="true" class:filled>
  <circle class="rim" cx="60" cy="60" r="56" />
  {#if claimable}
    <path class="plus" d="M60 44v32M44 60h32" />
  {:else if filled}
    <circle cx="60" cy="60" r="42" fill="#fff" stroke="#d5d8e6" stroke-width="2" />
    {#if kind === 'starter'}
      <circle cx="60" cy="60" r="21" fill="#d93a24" />
      <circle cx="60" cy="60" r="16" fill="#ffe3a3" />
      <path d="M51 60q5-7 9 0t9 0" fill="none" stroke="#d99a1c" stroke-width="3" stroke-linecap="round" />
      {#each [0, 60, 120, 180, 240, 300] as turn}
        <path d="M60 24l7 11H53z" fill="#ffc23d" transform="rotate({turn} 60 60)" />
      {/each}
    {:else if kind === 'veg'}
      {#each [0, 45, 90, 135, 180, 225, 270, 315] as turn, i}
        <path
          d="M60 60C46 48 48 32 60 25c12 7 14 23 0 35z"
          fill={i % 2 ? '#2f8f4e' : '#5cb85c'}
          transform="rotate({turn} 60 60)"
        />
      {/each}
      {#each [[52, 50], [71, 56], [57, 72]] as [cx, cy]}
        <circle {cx} {cy} r="6.5" fill="#d93a24" />
      {/each}
    {:else if kind === 'starch'}
      {#each [[45, 49], [75, 49], [60, 74]] as [cx, cy]}
        <circle {cx} {cy} r="16.5" fill="#d98a35" />
        <path
          d="M{cx - 8} {cy - 3}q8-7 16 0M{cx - 7} {cy + 5}q7-6 14 0"
          fill="none"
          stroke="#ffd9a0"
          stroke-width="3"
          stroke-linecap="round"
        />
      {/each}
    {:else if kind === 'dessert'}
      <path d="M34 78 62 34q18 8 24 28z" fill="#fff1d6" />
      <path d="M34 78 86 62l2 9-51 16z" fill="#8a4b2a" />
      <path d="M62 34q18 8 24 28l-10 3Q72 48 56 43z" fill="#f28ba0" />
      <circle cx="68" cy="46" r="6" fill="#d93a24" />
    {:else}
      <circle cx="60" cy="60" r="27" fill="#eef0f8" stroke="#b9bfd9" stroke-width="2" />
      <circle cx="60" cy="60" r="21" fill="#8c1f3f" />
      <path d="M48 52q5-9 15-9" fill="none" stroke="#c9587a" stroke-width="4" stroke-linecap="round" />
    {/if}
  {/if}
</svg>

<style>
  svg {
    display: block;
    width: min(100%, 9.5rem);
    aspect-ratio: 1;
  }

  .rim {
    fill: none;
    stroke: #8e99d0;
    stroke-width: 2.5;
    stroke-dasharray: 7 6;
  }

  .filled .rim {
    fill: #fff;
    stroke: none;
  }

  .plus {
    fill: none;
    stroke: currentColor;
    stroke-width: 4;
    stroke-linecap: round;
  }
</style>
