import { ElementRef, Injectable } from '@angular/core';
import { Modal } from 'bootstrap';

const RETRASO_LIMPIEZA = 300;

@Injectable({
  providedIn: 'root'
})
export class ModalService {
  mostrar(elemento?: ElementRef): void {
    if (!elemento) return;
    new Modal(elemento.nativeElement).show();
  }

  cerrar(elemento?: ElementRef): void {
    if (!elemento) return;

    this.quitarFoco(elemento.nativeElement);
    Modal.getInstance(elemento.nativeElement)?.hide();
    this.limpiarTelon();
  }

  private quitarFoco(elementoModal: HTMLElement): void {
    const elementoActivo = document.activeElement;
    if (elementoActivo instanceof HTMLElement && elementoModal.contains(elementoActivo)) {
      elementoActivo.blur();
    }
  }

  private limpiarTelon(): void {
    setTimeout(() => {
      document.querySelectorAll('.modal-backdrop').forEach(sombra => sombra.remove());
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
    }, RETRASO_LIMPIEZA);
  }
}
