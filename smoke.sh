set -eu
mkdir -p shots
adb install -r sample/app/build/outputs/apk/debug/app-debug.apk
for kind in phone tablet; do
  if [ "$kind" = phone ]; then
    adb shell wm size 1080x2160
    adb shell wm density 420
  else
    adb shell wm size 1600x2560
    adb shell wm density 320
  fi
  adb shell am start -W -S -n dev.nowhere.sample/.MainActivity
  sleep 5
  dump() {
    adb shell uiautomator dump /sdcard/view.xml
    adb exec-out cat /sdcard/view.xml > "shots/$kind.xml"
    adb exec-out screencap -p > "shots/$kind-$1.png"
  }
  tap() {
    xy=$(python3 -c 'import re,sys,xml.etree.ElementTree as ET; a,b,c,d=map(int,re.findall(r"\d+",ET.parse(sys.argv[1]).find(".//*[@text=\""+sys.argv[2]+"\"]").get("bounds")));print((a+c)//2,(b+d)//2)' "shots/$kind.xml" "$1")
    adb shell input tap $xy
    sleep 2
  }
  dump start
  tap Options
  dump fields
  tap "Gift wrap"
  tap Pickup
  dump selected
  test "$(grep -o 'checked="true"' "shots/$kind.xml" | wc -l)" -ge 2
done
