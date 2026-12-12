---
title: Homelab
publishDate: 2025-08-01 00:00:00
img: /assets/stock-4.jpg
img_alt: Placeholder image, to be replaced with a network diagram of the homelab
description: |
  Self-hosted infrastructure on Proxmox: pfSense routing and firewall, reverse-proxied services
  with wildcard SSL, and a WireGuard VPN for remote access.
discipline: infra
kind: project
featured: false
tags:
  - Networking
  - Linux
  - Self-Hosting
---

My homelab is a small private network I run myself, and it's where I learn how infrastructure works by being responsible for it.

## How it's set up

- **Virtualization:** Proxmox runs everything. Services live in their own LXC containers with fixed addresses, so I can change or rebuild one without disturbing the rest.
- **Network:** pfSense handles routing, NAT, and the firewall.
- **Web access:** Nginx Proxy Manager is the single entry point for hosted services and sends each subdomain to the right container. One wildcard SSL certificate, verified through Cloudflare DNS, covers them all.
- **Remote access:** A WireGuard VPN on pfSense lets me reach the admin pages when I'm away. It uses split tunneling, so only homelab traffic goes through the VPN.

## Why it's built this way

A reverse proxy means certificates and routing are managed in one place instead of once per service. Verifying the certificate through DNS means a service doesn't have to be reachable from the internet to get valid HTTPS. Keeping the admin pages behind the VPN means they never need to be public.
