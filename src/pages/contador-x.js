import React, { useState, useEffect } from "react"
import Container from '../components/container'
import Main from '../components/main'
import Action from '../components/action'
import '../assets/styles/contador.css'

const ContadorX = () => {
  const [dias, setDias] = useState(0)
  const [horas, setHoras] = useState(0)
  const [minutos, setMinutos] = useState(0)

  useEffect(() => {
    // Data que parou de usar X.com: 9/11/2025
    const dataParada = new Date(2025, 10, 9) // mês é 0-indexado, então 10 = novembro

    const calcularTempo = () => {
      const hoje = new Date()
      const diferenca = hoje - dataParada
      const diasDecorridos = Math.floor(diferenca / (1000 * 60 * 60 * 24))
      const horasRest = Math.floor((diferenca % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutosRest = Math.floor((diferenca % (1000 * 60 * 60)) / (1000 * 60))

      setDias(diasDecorridos)
      setHoras(horasRest)
      setMinutos(minutosRest)
    }

    calcularTempo()

    // Atualizar a cada segundo para mostrar tempo real
    const intervalo = setInterval(calcularTempo, 1000)

    return () => clearInterval(intervalo)
  }, [])

  const mensagens = [
    "E você ainda tá vivo! Parabéns! 🎉",
    "Seu cérebro agradece. Sério, agradece. 🧠",
    "Tempo que você PODERIA estar desperdiçando, mas não está! 💪",
    "Sua saúde mental está em festa! 🎊",
    "Dia mais um de vitória contra o algoritmo viciante",
    "Quantos posts inflamados você NÃO leu? Todos! ✨",
    "Seu cortisol agradece silenciosamente",
    "Menos scrolling, mais sanidade",
  ]

  const mensagemAleatoria = mensagens[Math.floor(Math.random() * mensagens.length)]

  return (
    <Container>
      <Action />
      <Main>
        <div className="contadorContainer">
          <h1 className="contadorTitulo">
            <span className="emoji">🚫</span>
            Meu X Odômetro
            <span className="emoji">💪</span>
          </h1>

          <div className="contadorContent">
            <p className="contadorSubtitulo">Desde o grande desintox de 9 de novembro de 2025</p>

            <div className="contadorPrincipal">
              <div className="contadorNumero">
                <span className="numero">{dias}</span>
                <span className="unidade">dias</span>
              </div>

              <div className="contadorSecundario">
                <div className="tempo">
                  <span className="tempoNumero">{String(horas).padStart(2, '0')}</span>
                  <span className="tempoUnidade">h</span>
                </div>
                <span className="separador">:</span>
                <div className="tempo">
                  <span className="tempoNumero">{String(minutos).padStart(2, '0')}</span>
                  <span className="tempoUnidade">m</span>
                </div>
              </div>
            </div>

            <p className="contadorMensagem">{mensagemAleatoria}</p>

            <div className="contadorDescricao">
              <p>Sim, estou realmente contando. E você deveria estar orgulhoso.</p>
              <p className="pequeno">
                (Cada atualização de página gera uma nova mensagem motivadora. Você é bem-vindo. 😌)
              </p>
            </div>
          </div>
        </div>
      </Main>
    </Container>
  )
}

export default ContadorX
