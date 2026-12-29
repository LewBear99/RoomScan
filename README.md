# RoomScan

[Open RoomScan](https://lewbear99.github.io/RoomScan/) on your phone or computer. Scan a room, tap an object and save a cropped photo with a name, category, brand and condition. Everything runs in your browser. There are no accounts, paid APIs, servers to maintain or marketplace connections.

## Try it

1. Tap a label in the sample room. Its five example labels were placed by hand. You can try the entire save and edit flow without granting camera permission.
2. Choose **Start camera** and allow video access, or **Upload photo** and choose a picture. The first real scan downloads about 19 MB of scripts and model files from the site. Hold the phone still for a moment.
3. Select an object in the room or in **Detected items**. The camera stops and the frame used for the detection stays on screen. Use **Adjust crop** if necessary. Confirm the details and choose **Save to inventory**.
4. For an object the model missed, choose **Add manually** and draw a rectangle. On a keyboard, focus the image and use the arrows to move the box or Shift with arrows to resize it. **Full photo** resets the selection.
5. Open **Inventory** to search, filter, edit or delete a saved item. Select a saved label again to change its entry. **Resume camera** starts a new scan.

## What the detector can tell you

RoomScan uses [TensorFlow.js COCO-SSD](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd) with the lightweight MobileNet V2 model. It suggests common object classes using a confidence threshold of 46%. It ignores person detections. The score is a model estimate. Check the label, crop and details yourself. Brands and condition start blank or unconfirmed. The model cannot identify every object, exact product or model number.

Try selecting the bundled [living-room photo](assets/living-room.jpg) with **Upload photo** to compare actual predictions with the example labels. The model can miss the lamp or coffee table. The sample is an illustration of how to use the interface.

## Data and privacy

- The camera requests video only, with a preference for the rear camera. The camera stops on item review, page hiding or switching to Inventory. **Sample room** returns to the example.
- The file picker reads your photo locally. There is no image upload endpoint or analytics script. The app fetches its static files from its own host. A web host still receives normal page and file requests.
- Only the selected crop and item metadata are saved to [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API). Saved images are JPEGs up to 1,080 pixels on the longest edge. Review the crop for anything private before you save.
- Records are specific to the browser profile and web origin. Anyone using that profile or code served from the same origin can potentially access them. GitHub Pages projects on the same username.github.io host share an origin. For sensitive inventories, use a separate trusted origin or a dedicated local port. There is no password, cloud backup or sync.
- Clearing website data, browser eviction, or leaving a private browsing session can erase records. Keep your original photos elsewhere.

## Run on macOS

Use a current browser and Python 3. In Terminal, run these commands if you are starting from GitHub.

```sh
git clone https://github.com/LewBear99/RoomScan.git
cd RoomScan
python3 -m http.server 8765 --bind 127.0.0.1
```

If you already have the files, open Terminal in the folder containing `index.html` and run only the last command. Visit [http://127.0.0.1:8765/](http://127.0.0.1:8765/) on that Mac. Stop the server with Control-C. With Node.js installed, another option is `npx --yes http-server . -a 127.0.0.1 -p 8765`.

Use the HTTPS site for testing on a phone. Opening a file directly can prevent the browser from loading the model, and an ordinary HTTP network address can block [camera access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). No build, environment variables or package installation are needed for the published app.

## Publish a copy

1. Fork this repository, or push its contents to the root of a new GitHub repository. Keep `assets/`, `vendor/` and `.nojekyll` with `index.html`. A public repository works with GitHub Free.
2. In **Settings → Pages**, choose **Deploy from a branch**. Select **main** and **/(root)**, then **Save**.
3. After deployment, open the HTTPS URL shown in Pages. In a fork, change the project links in this README to your own. For other static hosting, serve the same folder over HTTPS, including all five extensionless model weight files.

See [GitHub’s publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Site files are public. Keep personal photographs and data out of your repository.

## Test checklist

| Action | Expected result |
| --- | --- |
| Open the app in a fresh browser profile | The sample appears without prompting for camera access. The inventory starts empty. |
| Use the eye and expand controls, then sort the list | Labels hide and return, the view expands, and rows sort by name. Labels still point to their objects. |
| Start the camera and deny access | A message explains how to proceed. Choosing a photo still works. |
| Upload the sample JPEG and tap a prediction | Real boxes appear. A crop, suggested class and confidence appear for review. No request contains the photo. |
| Try a plain wall or an unsupported file | A no-results message or a readable error appears. You can select another file. |
| Start the camera and move slowly, then tap a label | Labels update. Tapping freezes a matching image. The video track stops. |
| Save a crop, reload, edit, search and delete | Changes persist in the same browser. Cancelling deletion keeps the item. Confirming deletion removes it. |
| Test portrait and landscape on iPhone Safari and Android Chrome | Controls remain usable. Cards and labels align with the displayed image after rotation. |

If the camera is unavailable, use the file picker. If detection fails, reload with a network connection or select **Add manually**. If saving fails, check free space and browser site-data settings before retrying.

## Project files and credits

- `index.html` contains the scanner, inventory and dialogs. `style.css` handles responsive layouts. `app.js` manages the camera, Canvas processing, detector, item review and IndexedDB storage.
- [Bundled detector files and licenses](vendor/SOURCES.md) include TensorFlow.js 4.22.0, COCO-SSD 2.2.3 and model weights. They are loaded on demand. Input frames are scaled to at most 640 pixels for inference. The app keeps the larger frame for cropping.
- [DM Sans](https://fontsource.org/fonts/dm-sans) is locally hosted under the [SIL Open Font License](assets/DM-Sans-OFL.txt). Icons are inline SVG.
- The [sample room](assets/living-room.jpg) was made for this project using OpenAI’s built-in image generation tool.

<details>
<summary>Sample image prompt</summary>

Use case: photorealistic-natural
Asset type: landscape 3:2 interior photograph for the sample room of a home inventory camera app. Just a full bleed PHOTO, no text, graphic, framing or UI.
Create a beautiful, sunlit, editorial photo of a relaxed and thoughtfully designed midcentury modern living room, as if shot on a real camera for a Scandinavian design magazine, with natural character. Wide straight-on view, at eye level, horizontally composed, subtly elevated to see the table top. Show the seating group in its entirety, with breathing room, warm ivory wall at top, patterned rug and some wood floor along bottom. Five very distinct separated objects to be visible as subjects:
1. A long low moss olive green textured velvet sofa with visible legs sits against the wall left of center in the midground, with cream and muted rusty orange throw pillows.
2. A tall slender floor lamp with a glowing ivory rounded pleated paper shade at the LEFT end of sofa, close to the window.
3. A single tall lush potted broadleaf green ficus tree in a large warm earthenware planter, between sofa and armchair at the back RIGHT against the wall.
4. A beautiful caramel cognac saddle leather lounge armchair with a solid walnut wood frame, angled toward the sofa at the right foreground, fully visible.
5. A low oval solid medium walnut coffee table centered in foreground, with a short stack of design books and a little dark ceramic bowl on it.
A large elegant framed modern abstract art print with a gestural black shape and muted orange shape on cream hangs over sofa. Big bright windows at far left with sheer linen curtains, dappled directional golden sunlight streaming from the left, natural shadows, cozy cream textured wool rug with subtle line pattern. Tactile natural materials, subtle grain, rich colors, detailed, natural photographic realism, gorgeous soft contrast, inviting, warm, aspirational but lived-in. Wide enough to show all 5 objects clearly, no clipping. Avoid overly tidy glossy CGI render look, avoid washed out colors. No people, no pets, no labels, no watermarks, no typography, no overlays.

</details>
