FROM cytopia/ansible:latest-tools
USER root
RUN apk add --no-cache curl bash \
    && curl -fsSLo /usr/local/bin/kubectl "https://dl.k8s.io/release/v1.31.4/bin/linux/amd64/kubectl" \
    && chmod +x /usr/local/bin/kubectl
WORKDIR /work
ENTRYPOINT ["ansible-playbook"]
