# Ore Road

Helps artisanal and small-scale miners in Zambia find the nearest place to sell, ask for transport and share a truck.

**Live demo:** https://asm-mineral-transport-chikoma.vercel.app

![A map of Zambia comparing places to sell](docs/screenshot.png)

## The problem

A small load of ore can cost more to move than it earns. A miner needs to know which market is closest, whether a further one leaves more money after transport, and who else nearby could share the truck.

## What it does

- Finds places that buy a mineral, using a town or the phone's location, and shows them on a map
- Compares what is left after transport, because the closest market isn't always the best
- Takes a transport request and follows it through five steps, from asked to paid
- Stops a load from leaving until its papers are ticked
- Finds two loads going the same way and shows what each miner saves by sharing
- Works offline

## How distance and cost are worked out

Distance is a straight line over the Earth plus 30% for bends in the road. Each truck has a price per kilometre and a smallest charge. The app tries every truck, counts the trips and picks the cheapest. Shared loads split the cost by weight.

## How it works

| File | What is in it |
| --- | --- |
| `src/haul.js` | All the rules: distance, cost, steps, sharing |
| `src/places.js` | Towns, markets, prices and trucks |
| `src/border.js` | The outline of Zambia, from [Natural Earth](https://www.naturalearthdata.com/) |
| `src/app.js` | The pages |
| `test/haul.test.js` | Tests for the rules |

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Any static file server works. Tests need Node 20 or later: `npm test`.

## Limits

This is a working prototype. Mumbwa Mineral Market Centre and the Rufunsa gold buying centre are real places, but I haven't confirmed their opening hours. Places marked "Example only", all prices and all trucks are made up. Requests stay in the browser and don't reach real drivers. A live version would need a server, checked drivers and buyers, and real prices. The papers list is a reminder, not legal advice.

## How it was built

Built with help from Claude, an AI assistant.
