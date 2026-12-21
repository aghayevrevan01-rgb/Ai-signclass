"""
UZ ASKARLAMA PROQRAMI
Qurasdirma: pip install opencv-python
Ishe salmaq: python uz_askarlama.py
Cixmaq: kamera penceresinde Q duymesini basin.

Qeyd: Proqram uzleri askar edir, insanin kimliyini tanimir.
"""
import cv2

def main():
    model = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )
    if model.empty():
        print("Xeta: uz askarlama modeli yuklenmedi.")
        return

    camera = cv2.VideoCapture(0)
    if not camera.isOpened():
        print("Xeta: kamera acilmadi. Kamera icazelerini yoxlayin.")
        return

    print("Proqram ise dusdu. Cixmaq ucun Q duymesini basin.")
    while True:
        ok, frame = camera.read()
        if not ok:
            print("Kameradan goruntu alinmadi.")
            break

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = model.detectMultiScale(
            gray, scaleFactor=1.2, minNeighbors=5, minSize=(40, 40)
        )

        for (x, y, w, h) in faces:
            cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
            cv2.putText(frame, "Uz askarlandi", (x, max(y-10, 20)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)

        cv2.putText(frame, f"Askar edilen uzlerin sayi: {len(faces)}",
                    (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7,
                    (255, 255, 255), 2)
        cv2.imshow("Uz Askaralama Proqrami - Q: cixis", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    camera.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    main()
