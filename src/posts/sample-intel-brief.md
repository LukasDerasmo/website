---
title: "Sample brief: Solv Protocol exploit laundering path"
date: 2026-12-06
summary: A format sample for intelligence-style posts. Edit or delete before publishing.
tags: [sample, blockchain forensics, threat intelligence]
draft: true
# pdf: /pdfs/solv-post-mortem.pdf
---

> This is a sample that shows the post format. It stays hidden while `draft: true`. Replace the text, check every fact and source, then set `draft: false` to publish.

## Bottom Line Up Front

Funds taken in the 5 March 2026 Solv Protocol exploit (about 1,211 ETH, roughly $2.7M) moved across 8 wallets and ended in Tornado Cash. The on-chain trace stops at those deposits. The best leads for attribution are off-chain: a hub wallet’s RPC account and its cross-chain bridge activity.

## Key Judgments

1. **The attacker planned the exploit in advance.** *High confidence.* A rehearsal on 28 February and a 1 BRO dry run on 1 March came before the live attack.
2. **RAILGUN’s screening changed the laundering route.** *High confidence.* A 1,210.99 ETH deposit was flagged and withdrawn, and the funds went to Tornado Cash next.
3. **One operator controls the laundering wallets.** *Moderate confidence.* A single hub wallet funded both laundering wallets. Shared funding is a strong sign of common control, but not proof.

## Analysis

Write the argument here. Lead each paragraph with its claim, then give the evidence. Keep the reader in mind: someone who needs the conclusion and enough of the reasoning to trust it.

- Use short paragraphs and lists where they help.
- Say what the evidence does not show, as well as what it does.

## Sources

1. Name each source and what it supports, with a link. For example: the exploit transaction on a block explorer, supporting the mint loop and the amounts.
2. The MetaSleuth trace of the laundering wallets, supporting the 8-wallet path into Tornado Cash.
