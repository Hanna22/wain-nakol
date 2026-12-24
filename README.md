# Wain Nakol? (وين ناكل؟)

A restaurant picker for Amman. Every lit window on the hillside is a restaurant. Set the group size, budget and cravings, watch the windows switch off and on, then let the city choose.

Plain HTML, CSS and JavaScript modules: no framework, build step, API keys or tracking. The only outside request is for Google Fonts.

## Run it

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node test.mjs                 # checks the picker, city and data
```

## Files

- `js/restaurants.js`: the restaurants, dishes and Maps links
- `js/picker.js`: matching and choosing
- `js/city.js`: draws the hillside
- `js/plates.js`: draws the dishes
- `js/app.js`: controls, spin, result and sharing

Restaurant details are hand-written demo data. Prices are estimates and vegetarian tags are best effort, so check with the restaurant.
