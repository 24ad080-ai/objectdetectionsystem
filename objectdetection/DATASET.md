# Dataset Information

This project uses pre-trained YOLOv8 models from Ultralytics. The default models (`yolov8n`, `yolov8s`, `yolov8m`) are trained on the Microsoft COCO dataset.

## Microsoft COCO

- Full name: Microsoft Common Objects in Context (COCO)
- Number of classes: 80
- Common object categories include: person, bicycle, car, motorcycle, airplane, bus, train, truck, boat, traffic light, fire hydrant, stop sign, parking meter, bench, bird, cat, dog, horse, sheep, cow, elephant, bear, zebra, giraffe, backpack, umbrella, handbag, tie, suitcase, frisbee, skis, snowboard, sports ball, kite, baseball bat, baseball glove, skateboard, surfboard, tennis racket, bottle, wine glass, cup, fork, knife, spoon, bowl, banana, apple, sandwich, orange, broccoli, carrot, hot dog, pizza, donut, cake, chair, couch, potted plant, bed, dining table, toilet, tv, laptop, mouse, remote, keyboard, cell phone, microwave, oven, toaster, sink, refrigerator, book, clock, vase, scissors, teddy bear, hair drier, toothbrush.

## How this app uses the dataset

- The app does not ship with the COCO dataset itself.
- It uses pre-trained YOLOv8 weights and performs inference on:
  - uploaded images
  - uploaded videos
  - browser webcam frames
- The object classes and detection capabilities are those learned from COCO.

## Using a custom dataset

If you want to train on your own dataset, follow these general steps:

1. Prepare your dataset in YOLO format or COCO JSON format.
2. Train a custom YOLOv8 model locally with Ultralytics.
3. Replace the default model name used in `app.py` or add your custom model weights file.
4. Update `app.py` if you want to add a new model option in the frontend.

## Notes

- For best results on custom objects, training a custom YOLOv8 model is recommended.
- This project is configured for inference, not dataset collection or training.
