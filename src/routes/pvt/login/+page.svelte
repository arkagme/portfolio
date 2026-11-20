<script lang="ts">
	let { data, form } = $props();
</script>

<svelte:head>
	<title>Private · arkagme.com</title>
	<meta name="robots" content="noindex, nofollow, noarchive" />
</svelte:head>

<main class="gate">
	<form method="POST" class="card">
		<h1>Private page</h1>
		<p class="lede">Enter the password you were given.</p>

		{#if !data.configured}
			<p class="error" role="alert">This page is not set up yet.</p>
		{:else}
			<input type="hidden" name="next" value={data.next} />
			<label for="password">Password</label>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				id="password"
				name="password"
				type="password"
				autocomplete="current-password"
				required
				autofocus
				aria-invalid={form?.error ? 'true' : undefined}
				aria-describedby={form?.error ? 'password-error' : undefined}
			/>
			{#if form?.error}
				<p class="error" id="password-error" role="alert">{form.error}</p>
			{/if}
			<button type="submit">Open</button>
		{/if}
		<a class="home" href="/">arkagme.com</a>
	</form>
</main>

<style>
	.gate {
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: 16px;
		background: #f4f4f2;
		color: #111;
		font-family: system-ui, sans-serif;
	}
	.card {
		width: min(360px, 100%);
		display: grid;
		gap: 12px;
		padding: 32px;
		background: #fff;
		border: 1px solid rgba(17, 17, 17, 0.12);
		border-radius: 8px;
	}
	h1 {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
	}
	.lede {
		margin: 0 0 8px;
		font-size: 14px;
		color: #4a4a4a;
	}
	label {
		font-size: 13px;
		font-weight: 500;
	}
	input[type='password'] {
		height: 40px;
		padding: 0 12px;
		font: inherit;
		border: 1px solid rgba(17, 17, 17, 0.24);
		border-radius: 6px;
	}
	input[type='password']:focus-visible,
	button:focus-visible,
	.home:focus-visible {
		outline: 2px solid #1747e6;
		outline-offset: 2px;
	}
	button {
		height: 40px;
		font: inherit;
		font-weight: 600;
		color: #fff;
		background: #111;
		border: 0;
		border-radius: 6px;
		cursor: pointer;
	}
	button:hover {
		background: #333;
	}
	.error {
		margin: 0;
		font-size: 13px;
		color: #b42318;
	}
	.home {
		justify-self: start;
		font-size: 13px;
		color: #4a4a4a;
	}
</style>
