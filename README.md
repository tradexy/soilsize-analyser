# SoilSize Analyser

Browser-based, privacy-first soil & granular material grain-size distribution estimator powered by ONNX Runtime Web (WebAssembly).

- **Live Demo:** https://soil.lumislist.com (mirror: https://soilgs.pages.dev)
- **Contact:** dftopcat@gmail.com

## About the Project

SoilSize was built as a practical, interactive web/mobile demo during the **Kaggle "Predicting Soil Grain Size Distributions from Images"** competition (BOKU Vienna / EU GRID), finishing **220 / 1,010** on the private leaderboard (Private EMD `23.246`).

We joined towards the end of the 6-month competition (with only 9 days remaining) and trained with modest resources — a **Mac, Kaggle notebooks, and Google Colab** — compared to teams with far larger GPU compute, leaving limited time for extended training and iterations.

## Features

- **100% On-Device Inference:** Runs a 4-view ConvNeXt-Femto ONNX model (~19 MB) directly in the browser via WebAssembly — photos never leave the user's device.
- **Mobile & Desktop Friendly:** Upload single or multiple photos from folders/gallery, take a photo directly from a phone camera, or try 4 pre-calibrated Montréal sample soils.
- **2-Point Scale Calibration:** Calibrate `px/mm` by tapping two ends of a ruler, measuring tape, any flat object of known length, or pick from global coins (GBP, EUR, USD, and widely used world coins).
- **Practical Field Insights & Material Reference Check:** Filterable catalog of 50+ soils, fertilisers, aggregates, and industrial materials across Agriculture, Civil Engineering, Environmental, and Mining/Glass/Ceramics, plus CSV export.

## Running Locally

Static browser mode (no Python dependencies required):

```bash
python3 -m http.server 8765 --directory web
```

Or with the optional local Python server (`server.py`):

```bash
python3 server.py --port 8765
```

## Attribution & Limitations

Sample soils and trained compact weights use the open **Montréal Soil Dataset (CC BY 4.0)**. SoilSize is an educational and visual screening tool and is not a replacement for certified laboratory sieve or hydrometer testing.
