# RoomScan

[Open RoomScan](https://lewbear99.github.io/RoomScan/) on your phone or computer. Scan a room, tap an object and save a cropped photo with a name, category, brand, condition and optional estimated value in CAD. Everything runs in your browser. Named profiles and their inventories are stored in the browser. Local profiles work without an account. Optional Google sign-in uses Netlify Identity.

## Try it

1. Tap a label in the sample room. Its five example labels were placed by hand. You can try the entire save and edit flow without granting camera permission.
2. Choose **Start camera** and allow video access, or **Upload photo** and choose a picture. The first real scan downloads about 19 MB of scripts and model files from the site. Hold the phone still until **Live · Refined** appears, or tap **Freeze & refine** for a closer scan. For a test without a camera, choose **How it works → Scan an example photo**.
3. Select an object in the room or in **Detected items**. The camera stops and the frame used for the detection stays on screen. Use **Adjust crop** if necessary. Confirm the details and choose **Save to inventory**.
4. For an object the model missed, choose **Add manually** and draw a rectangle. On a keyboard, focus the image and use the arrows to move the box or Shift with arrows to resize it. **Full photo** resets the selection.
5. Open **Inventory** to search, filter, edit or delete a saved item. Select a saved label again to change its entry. **Resume camera** starts a new scan.

## Return to your items

[Profile](https://lewbear99.github.io/RoomScan/#profile) shows up to six recent items. Select one to edit it, or choose **View inventory** to see the whole collection.

- **Personal** is the starting profile. If you used the original version, your items and cropped photos carry over automatically in the same browser. The upgrade runs as one IndexedDB transaction.
- Use the pencil to change the display name or colour. Select **New profile** for a separate empty inventory. A checkmark identifies the current profile.
- Selecting a different profile clears the unsaved scan. New tabs reopen your most recently selected profile. Tabs already in use keep their own selection.
- Profiles organize items locally. Anyone with access to the same browser can switch between them. Optional Google sign-in opens an account-specific inventory in the current browser. Google account profiles can sync with private cloud storage when cloud sync is enabled.

## Google sign-in

Open **Profile**, then **Sign in with Google**. Netlify Identity handles Google authentication and verifies the returned account before RoomScan opens its local inventory. Existing local profiles remain available after signing out. Returning with the same Google account in the same browser opens its previous inventory. If earlier items were saved under a local profile, use **Recover local saved items** while signed in to copy them into the account inventory. RoomScan requests persistent browser storage when available.

- Google and Netlify process account information, including name and email. RoomScan stores the account identifier and display name locally, along with saved inventory items. Saved photos and details remain in browser storage and may be copied to private Netlify Blobs storage when Google account sync is enabled.
- A successful Google sign-in creates a remembered device session for 30 days. Reloading or closing tabs preserves the session and inventory in this browser. Signing out clears the device session while keeping the account’s saved items. Signing in again opens those items. Local storage is not a security boundary against someone with access to your browser or other code on the same web origin.
- The login page is deployed from `netlify-login/` to the dedicated [Netlify site](https://remarkable-marzipan-88933f.netlify.app/). Its Identity settings allow Google using Netlify's default configuration. The main app stays on GitHub Pages.
- Google sign-in is optional. If the provider is unavailable, close the sign-in window and continue using local profiles.

## Device sync deployment
The cloud service is built for the existing dedicated Netlify site. Deploy the repository using its `netlify.toml` with the login directory as the publish folder and the inventory function outside that folder. Netlify Identity must remain enabled. The inventory API derives each account's storage prefix from a server-verified Google identity. The app retains unsent changes on the device and syncs on save, focus, reconnection and periodic checks. Explicit sign-out revokes the device credential when online.

Before publishing the matching GitHub Pages frontend, verify that the Netlify inventory function is deployed, that an unauthenticated request cannot retrieve inventory, and that a real Google sign-in issues a device credential. Run `npm test` for server-side checks. The cloud storage service is deployed to the existing Netlify login site. A real Google-account sign-in and a second physical device are needed to verify the final end-to-end experience.

## What the detector can tell you

RoomScan uses [TensorFlow.js COCO-SSD](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd) with the lightweight MobileNet V2 model. It suggests common object classes and skips person detections. The score is a model estimate. Check the label, crop and details yourself. Brands and condition start blank or unconfirmed. The model cannot identify every object, exact product or model number.

While moving, the camera checks the full scene. When the view settles, RoomScan checks the same frame at six scales and positions in total. It compares the full view with four overlapping corners and a closer centre view, removes predictions cut off by internal tile edges, and merges duplicates. Motion interrupts refinement. Devices running the detector on the CPU or with slow inference use **Quick scan** during live capture. **Freeze & refine** and photo input always request the detailed scan.

The quick preview uses a 60% threshold. Detailed scans keep suggestions at 55% or higher, or at 42% or higher when another view supports the same class and position. The displayed score comes from the model. Repeated detections do not add to that score.

### Reproduce a comparison

Use **Upload photo** with the [living room](assets/living-room.jpg) or [home office](assets/office.jpg). Both are generated examples. The initial sample overlay uses fixed labels, while the photo picker and office demo run the actual detector.

| Image | Original full view | Detailed scan in Chrome |
| --- | --- | --- |
| Living room | Sofa, potted plant, chair | Also found the table and bowl. Missed the lamp. |
| Home office | Labelled the mug as a second mouse and marked the laptop keyboard separately | Identified the mug as a cup and found a book, laptop, clock, chair, mouse, plant and backpack. Missed the bottle. |

These are observations on two examples with a simulated camera feed and uploaded images. They do not establish a general accuracy rate. Results can vary with lighting, image size and device.

## Data and privacy

- The camera requests video only, with a preference for the rear camera. The camera stops on item review, page hiding or switching to Inventory or Profile. **Sample room** returns to the example.
- The file picker reads your photo locally. The scanner processes the image locally. With account sync enabled, only saved item crops and details are uploaded. There is no analytics script. The app fetches its static files from its own host. A web host still receives normal page and file requests.
- The selected crops, item details, profile names, colours and last selection are saved to [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API). Saved images are JPEGs up to 1,080 pixels on the longest edge. Review the crop for anything private before you save.
- Records are specific to the browser profile and web origin. Anyone using that profile or code served from the same origin can potentially access them. GitHub Pages projects on the same username.github.io host share an origin. For sensitive inventories, use a separate trusted origin or a dedicated local port. Local profiles have no cloud backup. Google-account synchronization requires the private cloud service and an authenticated account.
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
| Create a second profile and save the same sample item under a different name | Each profile shows its own entry. Reload reopens the selected profile. |
| While scanning, move the camera to another room, then stop | The quick preview changes, followed by a refined view on capable hardware. Freeze &amp; refine stops video and checks the still frame. |
| Test portrait and landscape on iPhone Safari and Android Chrome | Controls remain usable. Cards and labels align with the displayed image after rotation. |

If the camera is unavailable, use the file picker. If detection fails, reload with a network connection or select **Add manually**. If saving fails, check free space and browser site-data settings before retrying.

## Project files and credits

- `index.html` contains the scanner, inventory and dialogs. `style.css` handles responsive layouts. `app.js` manages the camera, Canvas processing, detector, item review and profile navigation. `profiles.js` handles IndexedDB storage and upgrades. `detection.js` handles motion checks, close-ups and prediction merging.
- [Bundled detector files and licenses](vendor/SOURCES.md) include TensorFlow.js 4.22.0, COCO-SSD 2.2.3 and model weights. They are loaded on demand. Input frames are scaled to at most 640 pixels for inference. The app keeps the larger frame for cropping.
- [DM Sans](https://fontsource.org/fonts/dm-sans) is locally hosted under the [SIL Open Font License](assets/DM-Sans-OFL.txt). Icons are inline SVG.
- The [sample room](assets/living-room.jpg) and [office example](assets/office.jpg) were made for this project using OpenAI’s built-in image generation tool.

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

<details>
<summary>Office image prompt</summary>

Use case: photorealistic-natural
Asset type: realistic test photo for an on-device household object detector.
A natural detailed 3:2 landscape photograph of a real person's bright small home office, viewed from six feet away from a slight diagonal, looking slightly down, ordinary phone camera. A wide light oak desk and one gray upholstered office chair, and a black backpack on the floor to the right. On the desk against a pale blue wall, an open silver laptop with a visible neutral blue screen in the middle, a small black computer mouse to its right on a light mouse mat, and a white ceramic coffee mug slightly forward of the laptop at the opposite side. A small leafy green potted houseplant at the far right end of the desk. A few books and stainless steel water bottle at the far left. Round white wall clock with black hands high on wall. Window light. Realistic detail, soft natural shadows, informal interior, each object separated and unobscured, belongings of various scales. No people. No visible logos, watermarks, annotations, labels or overlays.

</details>
