// redpsalm.com: the game launcher, the screenshot viewer, scroll reveals, nav highlight,
// and the contact form (sent through Web3Forms to the developer's inbox).
(() => {
	const cfg = window.RED_PSALM || {};

	// --- The game: loaded into the frame only when asked (it's a big download). ---
	const frame = document.getElementById("play-frame");
	const start = document.getElementById("play-start");
	const full = document.getElementById("play-full");
	if (frame && start) {
		start.addEventListener("click", () => {
			const iframe = document.createElement("iframe");
			iframe.src = "play/";
			iframe.title = "Red Psalm";
			iframe.allow = "fullscreen; autoplay; gamepad; clipboard-write";
			iframe.setAttribute("allowfullscreen", "");
			frame.querySelector(".cover").remove();
			frame.appendChild(iframe);
			iframe.focus();
			if (full && frame.requestFullscreen) full.hidden = false;
		});
		if (full) full.addEventListener("click", () => {
			const f = frame.querySelector("iframe");
			(f || frame).requestFullscreen().catch(() => {});
			if (f) f.focus();
		});
	}

	// --- Screenshots: click for the big one. ---
	const box = document.querySelector(".lightbox");
	if (box && box.showModal) {
		const img = box.querySelector("img");
		document.querySelectorAll(".gallery button").forEach((b) => b.addEventListener("click", () => {
			img.src = b.dataset.full;
			img.alt = b.querySelector("img").alt;
			box.showModal();
		}));
		box.querySelector(".close").addEventListener("click", () => box.close());
		box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
	}

	// --- Reveal sections as they scroll in; highlight the nav link of the one on screen. ---
	const reveals = document.querySelectorAll(".reveal");
	if ("IntersectionObserver" in window) {
		const io = new IntersectionObserver((entries) => entries.forEach((e) => {
			if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
		}), { rootMargin: "0px 0px -8% 0px" });
		reveals.forEach((r) => io.observe(r));
		const links = new Map([...document.querySelectorAll(".nav ul a")].map((a) => [a.getAttribute("href").slice(1), a]));
		const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
			if (!e.isIntersecting) return;
			links.forEach((a) => a.classList.remove("on"));
			const a = links.get(e.target.id);
			if (a) a.classList.add("on");
		}), { rootMargin: "-45% 0px -50% 0px" });
		links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
	} else {
		reveals.forEach((r) => r.classList.add("in"));
	}

	// --- Contact form. ---
	const form = document.getElementById("contact-form");
	const status = document.getElementById("cf-status");
	if (form) form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const say = (text, bad) => { status.textContent = text; status.classList.toggle("bad", !!bad); };
		const data = Object.fromEntries(new FormData(form));
		if (!data.name.trim() || !data.message.trim() || !/^\S+@\S+\.\S+$/.test(data.email)) {
			say("Please fill in your name, a valid email and a message.", true);
			return;
		}
		if (data.botcheck) return;  // a bot filled the hidden box
		if (!cfg.WEB3FORMS_KEY) {
			say(cfg.CONTACT_EMAIL ? "The form isn't connected yet: please email " + cfg.CONTACT_EMAIL + "." : "The form isn't connected yet. Please try again soon.", true);
			return;
		}
		const button = form.querySelector("button[type=submit]");
		button.disabled = true;
		say("Sending...");
		try {
			const res = await fetch("https://api.web3forms.com/submit", {
				method: "POST",
				headers: { "Content-Type": "application/json", Accept: "application/json" },
				body: JSON.stringify({
					access_key: cfg.WEB3FORMS_KEY,
					subject: "Red Psalm: " + data.topic,
					from_name: "redpsalm.com",
					name: data.name,
					email: data.email,
					replyto: data.email,
					topic: data.topic,
					message: data.message,
				}),
			});
			const out = await res.json().catch(() => ({}));
			if (res.ok && out.success) {
				form.reset();
				say("Thanks, your message was sent. I'll reply to the email address you gave.");
			} else {
				say("That didn't go through (" + (out.message || res.status) + "). Please try again.", true);
			}
		} catch (err) {
			say("Couldn't reach the mail service. Check your connection and try again.", true);
		} finally {
			button.disabled = false;
		}
	});
})();
