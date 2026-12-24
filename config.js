/* Everything Nate is likely to change lives here. */
window.SITE = {
  phone: "815-546-3032",
  sms: "+18155463032",

  /* Admin page web app URL. The Admin tab stays hidden while this is blank.
     Google sharing on the sheet and video folder controls who can get in. */
  adminUrl: "https://script.google.com/macros/s/AKfycbwfDMdQrks9R59i6cLlKxN0LzEaEnuwbrPgeiIJhqq1iCvW4Ue37Iabn38TTesgeQ2M/exec",

  /* Google Sheet web app URL (see google-sheet/SETUP.md). While blank, the form writes a text message instead. */
  endpoint: "https://script.google.com/macros/s/AKfycbycvXbnaNge6o3ZeKCLpBctmi0ntQnP-Q2-d3QgXESMzFZpG1HypD7_VGNUGdiiqRo/exec",

  positions: ["Infield", "Outfield", "Pitcher", "First base", "Catcher"],

  services: [
    { id: "breakin",  name: "Break-in & forming", blurb: "Yumomi-style break-in and shaping, so a stiff new glove closes the way you want it to." },
    { id: "relace",   name: "Relacing",           blurb: "Fresh lace for loose, dried or broken lacing." },
    { id: "repair",   name: "Repair",             blurb: "Broken laces, a floppy web and other game-day damage." },
    { id: "restore",  name: "Restoration",        blurb: "Bring a worn or old favorite glove back to life." }
  ],

  /* Asked only when a customer picks break-in. "Not sure" is added to each automatically. */
  breakin: [
    { label: "Where do you want the pocket?", short: "Pocket",
      options: ["Base of the web", "Index finger", "Middle of the palm"] },
    { label: "Where should the hinge be (how should it close)?", short: "Hinge",
      options: ["Thumb to pinky", "Thumb to ring finger", "Thumb to middle finger"] },
    { label: "What shape are you after?", short: "Shape",
      options: ["Deep, rounded pocket", "Shallow and flat for quick transfers", "Wide open / flared", "V-shaped"] }
  ],

  /* Fill in as Nate sends pricing. Example:  breakin: { Infield: "$50", Catcher: "$65" }
     Anything left blank shows as "Quote". */
  prices: { breakin: {}, relace: {}, repair: {}, restore: {} },

  /* Add a `file` (e.g. "assets/videos/breakin.mp4") to play a video on the page.
     Without one, the card links to the Facebook post. */
  videos: [
    { title: "Yumomi break-in & forming", url: "https://www.facebook.com/share/p/1CgRySuWo8/", file: "" },
    { title: "Outfielder's glove",        url: "https://www.facebook.com/share/p/1GwtLKRbC3/", file: "" }
  ]
};
