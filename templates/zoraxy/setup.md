## First sign-in

Open the app right after deploying and create the admin account. Until you do, anyone who reaches the page can create it.

## Turn off TLS in Zoraxy

LitePod already handles HTTPS. By default Zoraxy redirects port 80 to HTTPS too, which causes an endless redirect behind LitePod. In Zoraxy's global settings:

1. Turn off **Use TLS to serve proxy request**.
2. Set **Inbound / Proxy Listening Port** to `80` and click **Apply**.

## Proxy a site

1. In LitePod, add the site's domain to this app and point it to port `80`. Port `8000` is only the management UI.
2. In Zoraxy, create an HTTP proxy rule for that same domain, with the address of your service as the target.

Let LitePod issue the certificates. Zoraxy's own certificate requests are not needed here.

## Not included

- **Docker container discovery:** it needs the host's container socket, which LitePod doesn't mount. Type the target address by hand.
- **ZeroTier and mDNS:** they need access to host devices and the local network.
- **TCP and UDP stream proxying:** only ports 80 and 8000 are reachable. To expose another port, add it to the compose file.

`ZORAXY_FASTGEOIP=true` speeds up country rules but uses about 1 GB more RAM.
