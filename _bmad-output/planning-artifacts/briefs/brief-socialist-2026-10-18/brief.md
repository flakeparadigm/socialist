---
title: "Product Brief: Socialist"
status: final
created: 2026-10-18
updated: 2026-10-18
---

# Product Brief: Socialist

## Executive Summary

Socialist is a small, self-hosted web app where friends send things to each other's lists: links, or just a line of text. Each person keeps one or more lists that work like a cross between an inbox and a to-do list. Friends submit items, and the owner sees what's new, reacts, saves what matters, and clears the rest.

It started with a daily annoyance: friends send me links all the time, across several different chat apps, and the links vanish into conversation. I forget where they were sent, and I can't find them again later. Socialist gives those links one home that is easy to find and easy to clear.

This is a hobby project for me and a circle of friends. It is not meant to scale or make money, and it will only matter if my friends actually use it. That makes ease of submitting the top priority.

## The Problem

Links shared in chat get buried under general conversation. They arrive in different apps from different people, so there's no single place to look. Coming back to one later means scrolling, guessing which app it was in, and often giving up. There's also no light way to say "got it, loved it" without turning it into a conversation, and no way to tell what I've already looked at.

## The Solution

Each user has lists. A list is a shared inbox for a topic or a group of friends. Friends add items (a link or plain text) to lists they've been given access to, from a fast add-item screen that works well on a phone.

For the list owner, every item has a state: **unread** (new since I last looked), **read**, **done**, or **archived** (hidden from the main page but still findable). I can react to an item and save it for later. A user can have several lists, such as music, articles to read, or one for each friend group, and keep any of them private.

## What Makes This Different

Nothing here is technically novel: link-saving apps and shared boards already exist. The difference is the shape. It's a **friend-to-friend inbox**, with a read/done/archive flow for the receiver and the lowest barrier I can manage for the sender, on a small closed system I control. The edge is fit and fun for one friend group, not a moat.

## Who This Serves

- **List owners (me, and any friend who wants their own lists):** receive things and keep track of them without digging through chats.
- **Contributors (me, friends):** want to send something over in seconds without caring about a new tool. They mostly use their phones.
- **Admin (me):** hands out invites, can see who is on the system, and share counts.

## Success Criteria

- **People actually start using it:** within the first month, most of the friends I invite have submitted at least one item. The bar goes up once that's met.
- I stop searching chats for links and go to Socialist instead.
- Submitting an item from a phone feels quick: a few taps, no friction.

## Scope (v1)

**In**
- Accounts, joined by one-time-use invite links. An admin distributes invites and sees all users.
- Users can send friend requests to people they know, and accept requests from others if they want
- Multiple lists per user, each set to **private**, **shared (limited visibility)**, or **shared (open visibility)**.
- Items are a link or plain text. Links show a preview (title, image).
- Owner workflow: unread, read, done, archive. Reactions on items. Save/bookmark for later.
- Simple permissions: only an item's creator edits it; its creator or the list owner deletes it; only the list owner manages read/done/archive.
- A **PWA** web app that works well on phones, with a fast, simple "add an item" flow.
- **Share-menu submission** where the platform supports it: the PWA registers as a Web Share Target, so on Chrome for Android a friend can share a link straight to Socialist. Elsewhere, such as iPhones, items are added by opening the app.
- Updates appear on page load; no live push at first.

**Out for now**
- Anonymous submissions, comments, stickers/sound/video, notifications, a native app, and a Telegram bot for sharing from platforms without share-menu support. See `addendum.md`.

## Risks and Open Questions

- **Ease of submitting is the make-or-break feature.** Adding an item is still more effort than pasting into a chat, and the main risk is that friends keep texting me instead. v1 includes share-menu submission through the Web Share Target API, but it is only supported on Chrome for Android today. Friends on iPhones, and on other browsers, must open the app to add something. If those friends don't bother in v1, that's the first thing to fix.

## Vision

If it works, it becomes the friend group's shared place for "look at this": a lightweight inbox with a bit of personality. The likely first addition is a **Telegram bot** for sharing from platforms the Web Share Target doesn't cover, such as iPhones, since most friends already use Telegram. After that: comments, animated sticker surprises when you open a list a friend has added to, sound or video shares, and anonymous submissions. These come only after the basics prove people use it. Details are in `addendum.md`.
