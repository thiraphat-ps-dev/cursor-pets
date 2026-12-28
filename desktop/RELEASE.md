A test version. Every build is opened automatically on GitHub's Mac and Windows machines, but it has not been used by a person on a Mac yet. Please report what breaks.

New in 0.1.4: a window where you choose by picture. Pets, clothes, friends, home and size are all in one place, with a search box. On Windows, click the cat icon; on a Mac, click it and choose **Choose with pictures…**. The app can also open when the computer starts, and it hides while something fills the screen. Both have a switch.

ใหม่ใน 0.1.4: หน้าต่างเลือกแบบเห็นรูป รวมตัวละคร ชุด เพื่อน บ้าน และขนาดไว้ที่เดียว ค้นหาชื่อได้ บน Windows คลิกไอคอนแมวได้เลย บน Mac คลิกแล้วเลือก **เลือกแบบเห็นรูป…** ตั้งให้เปิดเองตอนเปิดเครื่องได้ และซ่อนเองตอนมีอะไรเต็มจอ ปิดเปิดได้ทั้งสองอย่าง

To update, quit the old version from its icon and install this one over it. Your settings stay.

แอปรุ่นทดลอง ให้ตัวละครตามเมาส์ได้ทั้งเครื่อง

| Your computer | File |
|---|---|
| Mac with Apple silicon (M1 or later) | `Cursor-Pets-mac-arm64.dmg` |
| Mac with Intel | `Cursor-Pets-mac-x64.dmg` |
| Windows | `Cursor-Pets-windows-setup.exe` |

On a Mac it needs macOS 13 or later. The app is not signed with a paid certificate, so your computer warns you the first time.

**Mac:** open the disk image and drag Cursor Pets to Applications. Open it once and close the warning. Then go to System Settings → Privacy & Security, scroll down and choose **Open Anyway**. The pet follows the mouse right away. To let it react to clicks, dragging and scrolling, choose **Allow clicks** and turn on Cursor Pets under Accessibility.

**Mac (ไทย):** ลากแอปลง Applications แล้วเปิดหนึ่งครั้ง ปิดคำเตือน จากนั้นไปที่ System Settings → Privacy & Security เลื่อนลงแล้วกด **Open Anyway** ถ้าอยากให้ตอบสนองตอนคลิก ลาก และเลื่อน ให้กด **อนุญาตให้รู้จังหวะคลิก** แล้วเปิดสวิตช์ Cursor Pets ใน Accessibility

**Windows:** if a blue warning appears, choose **More info** → **Run anyway**. If Smart App Control is on, Windows blocks the app and offers no way past it. Please leave Smart App Control on and use the [web page](https://thiraphat-ps-dev.github.io/cursor-pets/) or the browser extension instead.

**Windows (ไทย):** ถ้าขึ้นคำเตือนสีฟ้า ให้กด **More info** → **Run anyway** ถ้าเครื่องเปิด Smart App Control ไว้ แอปจะเปิดไม่ได้ ไม่ต้องปิดมัน ให้ใช้หน้าเว็บหรือ Extension แทน

The app uses mouse movement, clicks and scrolling. The library that listens for clicks can also see key presses; the app ignores them. It saves only its own settings and sends nothing anywhere. To change pets or quit, click the cat icon in the menu bar or system tray.
